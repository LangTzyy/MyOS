import { createContext, useContext, useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
  type CollectionReference,
  type DocumentData,
} from "firebase/firestore";
import { useAuth } from "../auth/AuthContext";
import { computeTotalBalance, computeWalletBalance, isCategoryUsed, isWalletUsed } from "../lib/finance";
import { db } from "../lib/firebase";
import type { Category, Transaction, Wallet } from "../types";

export const STORAGE_KEY = "myfinance:data";

export interface TransactionState {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
}

export type NewWalletInput = Omit<Wallet, "id" | "createdAt" | "updatedAt">;
export type UpdateWalletInput = Partial<
  Omit<Wallet, "id" | "createdAt" | "updatedAt">
>;
export type NewCategoryInput = Omit<
  Category,
  "id" | "createdAt" | "updatedAt"
>;
export type UpdateCategoryInput = Partial<
  Omit<Category, "id" | "createdAt" | "updatedAt">
>;
export type NewTransactionInput = Omit<
  Transaction,
  "id" | "createdAt" | "updatedAt"
>;
export type UpdateTransactionInput = Partial<
  Omit<Transaction, "id" | "createdAt" | "updatedAt">
>;

export interface ActionResult {
  ok: boolean;
  error?: string;
  transactionId?: string;
}

export interface ImportCounts {
  wallets: number;
  categories: number;
  transactions: number;
}

export interface ImportResult extends ActionResult {
  imported?: ImportCounts;
}

type CollectionName = keyof TransactionState;

const EMPTY_STATE: TransactionState = {
  wallets: [],
  categories: [],
  transactions: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isValidWallet(item: unknown): item is Wallet {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    (item.type === "tunai" || item.type === "rekening") &&
    typeof item.initialBalance === "number" &&
    typeof item.createdAt === "string" &&
    typeof item.updatedAt === "string"
  );
}

function isValidCategory(item: unknown): item is Category {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    (item.type === "income" || item.type === "expense") &&
    typeof item.createdAt === "string" &&
    typeof item.updatedAt === "string"
  );
}

function isValidTransaction(item: unknown): item is Transaction {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === "string" &&
    (item.type === "income" ||
      item.type === "expense" ||
      item.type === "transfer") &&
    typeof item.amount === "number" &&
    typeof item.date === "string" &&
    typeof item.walletId === "string" &&
    typeof item.createdAt === "string" &&
    typeof item.updatedAt === "string"
  );
}

function isTransactionState(value: unknown): value is TransactionState {
  if (!isRecord(value)) return false;
  return (
    Array.isArray(value.wallets) &&
    value.wallets.every(isValidWallet) &&
    Array.isArray(value.categories) &&
    value.categories.every(isValidCategory) &&
    Array.isArray(value.transactions) &&
    value.transactions.every(isValidTransaction)
  );
}

function readLocalTransactionState(): TransactionState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isTransactionState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getFirestoreErrorMessage(error: unknown): string {
  if (
    isRecord(error) &&
    typeof error.code === "string" &&
    (error.code === "permission-denied" ||
      error.code.endsWith("/permission-denied"))
  ) {
    return "Akses ditolak, periksa security rules Firestore";
  }
  return error instanceof Error
    ? error.message
    : "Terjadi kesalahan saat mengakses Firestore.";
}

async function performAction(
  action: () => Promise<void>,
): Promise<ActionResult> {
  try {
    await action();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: getFirestoreErrorMessage(error) };
  }
}

interface TransactionContextValue extends TransactionState {
  loading: boolean;
  error: string | null;
  addWallet: (input: NewWalletInput) => Promise<ActionResult>;
  updateWallet: (
    id: string,
    input: UpdateWalletInput,
  ) => Promise<ActionResult>;
  deleteWallet: (id: string) => Promise<ActionResult>;
  addCategory: (input: NewCategoryInput) => Promise<ActionResult>;
  updateCategory: (
    id: string,
    input: UpdateCategoryInput,
  ) => Promise<ActionResult>;
  deleteCategory: (id: string) => Promise<ActionResult>;
  addTransaction: (input: NewTransactionInput) => Promise<ActionResult>;
  updateTransaction: (
    id: string,
    input: UpdateTransactionInput,
  ) => Promise<ActionResult>;
  deleteTransaction: (id: string) => Promise<ActionResult>;
  getWalletBalance: (walletId: string) => number;
  getTotalBalance: () => number;
  importLocalData: () => Promise<ImportResult>;
  clearAll: () => Promise<ActionResult>;
}

const TransactionContext = createContext<TransactionContextValue | null>(null);

export function TransactionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState<TransactionState>(EMPTY_STATE);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      setState(EMPTY_STATE);
      return () => {};
    }

    setState(EMPTY_STATE);
    setLoading(true);
    setError(null);
    const firstSnapshots = new Set<CollectionName>();
    const markFirstSnapshot = (name: CollectionName) => {
      firstSnapshots.add(name);
      if (firstSnapshots.size === 3) setLoading(false);
    };

    const walletsRef = collection(db, "users", uid, "wallets");
    const categoriesRef = collection(db, "users", uid, "categories");
    const transactionsRef = collection(db, "users", uid, "transactions");

    const unsubscribeWallets = onSnapshot(
      walletsRef,
      (snapshot) => {
        setState((current) => ({
          ...current,
          wallets: snapshot.docs.map(
            (item) => ({ ...item.data(), id: item.id }) as Wallet,
          ),
        }));
        markFirstSnapshot("wallets");
      },
      (snapshotError) => setError(getFirestoreErrorMessage(snapshotError)),
    );
    const unsubscribeCategories = onSnapshot(
      categoriesRef,
      (snapshot) => {
        setState((current) => ({
          ...current,
          categories: snapshot.docs.map(
            (item) => ({ ...item.data(), id: item.id }) as Category,
          ),
        }));
        markFirstSnapshot("categories");
      },
      (snapshotError) => setError(getFirestoreErrorMessage(snapshotError)),
    );
    const unsubscribeTransactions = onSnapshot(
      transactionsRef,
      (snapshot) => {
        setState((current) => ({
          ...current,
          transactions: snapshot.docs.map(
            (item) => ({ ...item.data(), id: item.id }) as Transaction,
          ),
        }));
        markFirstSnapshot("transactions");
      },
      (snapshotError) => setError(getFirestoreErrorMessage(snapshotError)),
    );

    return () => {
      unsubscribeWallets();
      unsubscribeCategories();
      unsubscribeTransactions();
    };
  }, [uid]);

  const getCollection = (name: CollectionName) => {
    if (!uid) throw new Error("Sesi pengguna tidak tersedia.");
    return collection(db, "users", uid, name);
  };

  const addWallet = async (input: NewWalletInput): Promise<ActionResult> =>
    performAction(async () => {
      const now = new Date().toISOString();
      const ref = doc(getCollection("wallets"));
      const { color, icon, ...fields } = input;
      const wallet: Wallet = {
        ...fields,
        ...(color === undefined ? {} : { color }),
        ...(icon === undefined ? {} : { icon }),
        id: ref.id,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, wallet);
    });

  const updateWallet = async (
    id: string,
    input: UpdateWalletInput,
  ): Promise<ActionResult> =>
    performAction(async () => {
      await setDoc(
        doc(getCollection("wallets"), id),
        { ...input, updatedAt: new Date().toISOString() },
        { merge: true },
      );
    });

  const deleteWallet = async (id: string): Promise<ActionResult> => {
    if (isWalletUsed(id, state.transactions)) {
      return {
        ok: false,
        error:
          "Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.",
      };
    }
    return performAction(async () => {
      await deleteDoc(doc(getCollection("wallets"), id));
    });
  };

  const addCategory = async (
    input: NewCategoryInput,
  ): Promise<ActionResult> =>
    performAction(async () => {
      const now = new Date().toISOString();
      const ref = doc(getCollection("categories"));
      const { color, icon, ...fields } = input;
      const category: Category = {
        ...fields,
        ...(color === undefined ? {} : { color }),
        ...(icon === undefined ? {} : { icon }),
        id: ref.id,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, category);
    });

  const updateCategory = async (
    id: string,
    input: UpdateCategoryInput,
  ): Promise<ActionResult> =>
    performAction(async () => {
      await setDoc(
        doc(getCollection("categories"), id),
        { ...input, updatedAt: new Date().toISOString() },
        { merge: true },
      );
    });

  const deleteCategory = async (id: string): Promise<ActionResult> => {
    if (isCategoryUsed(id, state.transactions)) {
      return {
        ok: false,
        error:
          "Kategori tidak dapat dihapus karena masih dipakai oleh transaksi.",
      };
    }
    return performAction(async () => {
      await deleteDoc(doc(getCollection("categories"), id));
    });
  };

  const addTransaction = async (
    input: NewTransactionInput,
  ): Promise<ActionResult> => {
    if (!uid) return { ok: false, error: "Sesi pengguna tidak tersedia." };
    const ref = doc(getCollection("transactions"));
    const result = await performAction(async () => {
      const now = new Date().toISOString();
      const transaction: Transaction = {
        id: ref.id,
        type: input.type,
        amount: input.amount,
        date: input.date,
        walletId: input.walletId,
        ...(input.toWalletId === undefined
          ? {}
          : { toWalletId: input.toWalletId }),
        ...(input.categoryId === undefined
          ? {}
          : { categoryId: input.categoryId }),
        ...(input.note === undefined ? {} : { note: input.note }),
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(ref, transaction);
    });
    return result.ok ? { ...result, transactionId: ref.id } : result;
  };

  const updateTransaction = async (
    id: string,
    input: UpdateTransactionInput,
  ): Promise<ActionResult> => {
    const current = state.transactions.find((item) => item.id === id);
    if (!current) {
      return { ok: false, error: "Transaksi tidak ditemukan." };
    }

    return performAction(async () => {
      const updated: Transaction = {
        ...current,
        ...input,
        updatedAt: new Date().toISOString(),
      };
      if (updated.type === "transfer") {
        delete updated.categoryId;
      } else {
        delete updated.toWalletId;
      }
      if ("note" in input && input.note === undefined) {
        delete updated.note;
      }
      await setDoc(doc(getCollection("transactions"), id), updated);
    });
  };

  const deleteTransaction = async (id: string): Promise<ActionResult> =>
    performAction(async () => {
      await deleteDoc(doc(getCollection("transactions"), id));
    });

  const clearCollection = async (
    collectionRef: CollectionReference<DocumentData>,
  ) => {
    const snapshot = await getDocs(collectionRef);
    for (let start = 0; start < snapshot.docs.length; start += 500) {
      const batch = writeBatch(db);
      snapshot.docs.slice(start, start + 500).forEach((item) => {
        batch.delete(item.ref);
      });
      await batch.commit();
    }
  };

  const clearAll = async (): Promise<ActionResult> =>
    performAction(async () => {
      await clearCollection(getCollection("wallets"));
      await clearCollection(getCollection("categories"));
      await clearCollection(getCollection("transactions"));
    });

  const importLocalData = async (): Promise<ImportResult> => {
    const localState = readLocalTransactionState();
    if (!localState) {
      return {
        ok: false,
        error: "Data lokal tidak ditemukan atau formatnya tidak valid.",
      };
    }

    try {
      const collections = [
        ["wallets", localState.wallets],
        ["categories", localState.categories],
        ["transactions", localState.transactions],
      ] as const;

      for (const [collectionName, records] of collections) {
        const collectionRef = getCollection(collectionName);
        for (let start = 0; start < records.length; start += 500) {
          const batch = writeBatch(db);
          records.slice(start, start + 500).forEach((record) => {
            batch.set(doc(collectionRef, record.id), record);
          });
          await batch.commit();
        }
      }

      return {
        ok: true,
        imported: {
          wallets: localState.wallets.length,
          categories: localState.categories.length,
          transactions: localState.transactions.length,
        },
      };
    } catch (importError) {
      return { ok: false, error: getFirestoreErrorMessage(importError) };
    }
  };

  const value: TransactionContextValue = {
    ...state,
    loading,
    error,
    addWallet,
    updateWallet,
    deleteWallet,
    addCategory,
    updateCategory,
    deleteCategory,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getWalletBalance: (walletId) => {
      const wallet = state.wallets.find((item) => item.id === walletId);
      return wallet ? computeWalletBalance(wallet, state.transactions) : 0;
    },
    getTotalBalance: () =>
      computeTotalBalance(state.wallets, state.transactions),
    importLocalData,
    clearAll,
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions(): TransactionContextValue {
  const context = useContext(TransactionContext);
  if (!context) {
    throw new Error(
      "useTransactions harus digunakan di dalam TransactionProvider",
    );
  }
  return context;
}
