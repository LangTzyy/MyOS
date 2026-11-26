import { createContext, useContext, useEffect, useReducer } from "react";
import { createSeedData, type TransactionState } from "../data/seed";
import {
  computeTotalBalance,
  computeWalletBalance,
  isCategoryUsed,
  isWalletUsed,
} from "../lib/finance";
import type { Category, Transaction, Wallet } from "../types";

export const STORAGE_KEY = "myfinance:data";

export type NewWalletInput = Omit<Wallet, "id" | "createdAt" | "updatedAt">;
export type UpdateWalletInput = Partial<
  Omit<Wallet, "id" | "createdAt" | "updatedAt">
>;

export type NewCategoryInput = Omit<Category, "id" | "createdAt" | "updatedAt">;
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
}

type Action =
  | { type: "ADD_WALLET"; payload: Wallet }
  | {
      type: "UPDATE_WALLET";
      id: string;
      payload: UpdateWalletInput;
      now: string;
    }
  | { type: "DELETE_WALLET"; id: string }
  | { type: "ADD_CATEGORY"; payload: Category }
  | {
      type: "UPDATE_CATEGORY";
      id: string;
      payload: UpdateCategoryInput;
      now: string;
    }
  | { type: "DELETE_CATEGORY"; id: string }
  | { type: "ADD_TRANSACTION"; payload: Transaction }
  | {
      type: "UPDATE_TRANSACTION";
      id: string;
      payload: UpdateTransactionInput;
      now: string;
    }
  | { type: "DELETE_TRANSACTION"; id: string }
  | { type: "SET_STATE"; payload: TransactionState };

function reducer(
  state: TransactionState,
  action: Action,
): TransactionState {
  switch (action.type) {
    case "ADD_WALLET":
      return { ...state, wallets: [...state.wallets, action.payload] };
    case "UPDATE_WALLET":
      return {
        ...state,
        wallets: state.wallets.map((w) =>
          w.id === action.id
            ? { ...w, ...action.payload, updatedAt: action.now }
            : w,
        ),
      };
    case "DELETE_WALLET":
      return {
        ...state,
        wallets: state.wallets.filter((w) => w.id !== action.id),
      };

    case "ADD_CATEGORY":
      return { ...state, categories: [...state.categories, action.payload] };
    case "UPDATE_CATEGORY":
      return {
        ...state,
        categories: state.categories.map((c) =>
          c.id === action.id
            ? { ...c, ...action.payload, updatedAt: action.now }
            : c,
        ),
      };
    case "DELETE_CATEGORY":
      return {
        ...state,
        categories: state.categories.filter((c) => c.id !== action.id),
      };

    case "ADD_TRANSACTION":
      return {
        ...state,
        transactions: [action.payload, ...state.transactions],
      };
    case "UPDATE_TRANSACTION":
      return {
        ...state,
        transactions: state.transactions.map((t) =>
          t.id === action.id
            ? { ...t, ...action.payload, updatedAt: action.now }
            : t,
        ),
      };
    case "DELETE_TRANSACTION":
      return {
        ...state,
        transactions: state.transactions.filter((t) => t.id !== action.id),
      };

    case "SET_STATE":
      return action.payload;
  }
}

function isValidWalletRecord(item: unknown): item is Wallet {
  if (typeof item !== "object" || item === null) return false;
  const w = item as Record<string, unknown>;
  return (
    typeof w.id === "string" &&
    typeof w.name === "string" &&
    (w.type === "tunai" || w.type === "rekening") &&
    typeof w.initialBalance === "number"
  );
}

function isValidTransactionRecord(item: unknown): item is Transaction {
  if (typeof item !== "object" || item === null) return false;
  const tx = item as Record<string, unknown>;
  return (
    typeof tx.id === "string" &&
    (tx.type === "income" || tx.type === "expense" || tx.type === "transfer") &&
    typeof tx.amount === "number" &&
    typeof tx.date === "string" &&
    typeof tx.walletId === "string"
  );
}

function isTransactionState(value: unknown): value is TransactionState {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    Array.isArray(candidate.wallets) &&
    Array.isArray(candidate.categories) &&
    Array.isArray(candidate.transactions) &&
    candidate.wallets.every(isValidWalletRecord) &&
    candidate.transactions.every(isValidTransactionRecord)
  );
}

function loadInitialState(): TransactionState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isTransactionState(parsed)) return parsed;
    }
  } catch {
    // Gunakan seed bila localStorage kosong, rusak, atau berformat lama
  }
  return createSeedData();
}

export interface TransactionContextValue extends TransactionState {
  addWallet: (input: NewWalletInput) => Wallet;
  updateWallet: (id: string, input: UpdateWalletInput) => void;
  deleteWallet: (id: string) => ActionResult;

  addCategory: (input: NewCategoryInput) => Category;
  updateCategory: (id: string, input: UpdateCategoryInput) => void;
  deleteCategory: (id: string) => ActionResult;

  addTransaction: (input: NewTransactionInput) => Transaction;
  updateTransaction: (id: string, input: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;

  getWalletBalance: (walletId: string) => number;
  getTotalBalance: () => number;

  resetToSeed: () => void;
  clearAll: () => void;
}

const TransactionContext = createContext<TransactionContextValue | null>(null);

export function TransactionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan error penyimpanan lokal
    }
  }, [state]);

  const value: TransactionContextValue = {
    ...state,

    addWallet: (input) => {
      const now = new Date().toISOString();
      const wallet: Wallet = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: "ADD_WALLET", payload: wallet });
      return wallet;
    },
    updateWallet: (id, input) => {
      dispatch({
        type: "UPDATE_WALLET",
        id,
        payload: input,
        now: new Date().toISOString(),
      });
    },
    deleteWallet: (id) => {
      if (isWalletUsed(id, state.transactions)) {
        return {
          ok: false,
          error:
            "Dompet tidak dapat dihapus karena masih memiliki transaksi terkait.",
        };
      }
      dispatch({ type: "DELETE_WALLET", id });
      return { ok: true };
    },

    addCategory: (input) => {
      const now = new Date().toISOString();
      const category: Category = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: "ADD_CATEGORY", payload: category });
      return category;
    },
    updateCategory: (id, input) => {
      dispatch({
        type: "UPDATE_CATEGORY",
        id,
        payload: input,
        now: new Date().toISOString(),
      });
    },
    deleteCategory: (id) => {
      if (isCategoryUsed(id, state.transactions)) {
        return {
          ok: false,
          error:
            "Kategori tidak dapat dihapus karena masih dipakai oleh transaksi.",
        };
      }
      dispatch({ type: "DELETE_CATEGORY", id });
      return { ok: true };
    },

    addTransaction: (input) => {
      const now = new Date().toISOString();
      const transaction: Transaction = {
        ...input,
        id: crypto.randomUUID(),
        createdAt: now,
        updatedAt: now,
      };
      dispatch({ type: "ADD_TRANSACTION", payload: transaction });
      return transaction;
    },
    updateTransaction: (id, input) => {
      dispatch({
        type: "UPDATE_TRANSACTION",
        id,
        payload: input,
        now: new Date().toISOString(),
      });
    },
    deleteTransaction: (id) => {
      dispatch({ type: "DELETE_TRANSACTION", id });
    },

    getWalletBalance: (walletId) => {
      const wallet = state.wallets.find((w) => w.id === walletId);
      if (!wallet) return 0;
      return computeWalletBalance(wallet, state.transactions);
    },
    getTotalBalance: () =>
      computeTotalBalance(state.wallets, state.transactions),

    resetToSeed: () => {
      dispatch({ type: "SET_STATE", payload: createSeedData() });
    },
    clearAll: () => {
      dispatch({
        type: "SET_STATE",
        payload: { wallets: [], categories: [], transactions: [] },
      });
    },
  };

  return (
    <TransactionContext.Provider value={value}>
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions(): TransactionContextValue {
  const ctx = useContext(TransactionContext);
  if (!ctx) {
    throw new Error(
      "useTransactions harus digunakan di dalam TransactionProvider",
    );
  }
  return ctx;
}
