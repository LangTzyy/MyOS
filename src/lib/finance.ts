import type { Category, Transaction, Wallet } from "../types";

/** Mengembalikan tanggal lokal dalam format "YYYY-MM-DD". */
export function formatDateYYYYMMDD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Mengembalikan periode bulan dalam format "YYYY-MM". */
export function formatPeriodYYYYMM(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

/** Menghitung saldo dompet terkini: initialBalance + pemasukan - pengeluaran + transfer masuk - transfer keluar. */
export function computeWalletBalance(
  wallet: Wallet,
  transactions: readonly Transaction[],
): number {
  let balance = wallet.initialBalance;
  for (const tx of transactions) {
    if (tx.type === "income" && tx.walletId === wallet.id) {
      balance += tx.amount;
    } else if (tx.type === "expense" && tx.walletId === wallet.id) {
      balance -= tx.amount;
    } else if (tx.type === "transfer") {
      if (tx.walletId === wallet.id) balance -= tx.amount;
      if (tx.toWalletId === wallet.id) balance += tx.amount;
    }
  }
  return balance;
}

/** Menghitung total saldo seluruh dompet. */
export function computeTotalBalance(
  wallets: readonly Wallet[],
  transactions: readonly Transaction[],
): number {
  return wallets.reduce(
    (sum, w) => sum + computeWalletBalance(w, transactions),
    0,
  );
}

/** Menghitung ringkasan pemasukan, pengeluaran, dan selisih (transfer tidak dihitung). */
export function getTotals(
  transactions: readonly Transaction[],
  period?: string,
): { income: number; expense: number; net: number } {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (period && !tx.date.startsWith(period)) continue;
    if (tx.type === "income") income += tx.amount;
    else if (tx.type === "expense") expense += tx.amount;
  }
  return { income, expense, net: income - expense };
}

/** Menghitung pengeluaran per kategori untuk periode tertentu; transfer selalu dikecualikan. */
export function getExpenseByCategory(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  period?: string,
): { categoryId: string; amount: number }[] {
  return categories
    .filter((category) => category.type === "expense")
    .map((category) => ({
      categoryId: category.id,
      amount: transactions.reduce((total, transaction) => {
        if (
          transaction.type !== "expense" ||
          transaction.categoryId !== category.id ||
          (period !== undefined && !transaction.date.startsWith(period))
        ) {
          return total;
        }
        return total + transaction.amount;
      }, 0),
    }));
}

/** Mengembalikan label bulan singkat dalam Bahasa Indonesia, mis. "Nov 2026". */
export function formatMonthLabel(period: string): string {
  const [y, m] = period.split("-").map(Number);
  if (!y || !m) return period;
  return new Date(y, m - 1, 1).toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
  });
}

/** Mengembalikan daftar periode "YYYY-MM" unik dari transaksi plus bulan berjalan (terbaru dulu). */
export function getAvailablePeriods(
  transactions: readonly Transaction[],
): string[] {
  const set = new Set<string>([formatPeriodYYYYMM(new Date())]);
  for (const tx of transactions) {
    if (tx.date.length >= 7) set.add(tx.date.slice(0, 7));
  }
  return Array.from(set).sort((a, b) => b.localeCompare(a));
}

/** Memeriksa apakah dompet masih memiliki transaksi terkait (asal atau tujuan). */
export function isWalletUsed(
  walletId: string,
  transactions: readonly Transaction[],
): boolean {
  return transactions.some(
    (tx) => tx.walletId === walletId || tx.toWalletId === walletId,
  );
}

/** Memeriksa apakah kategori masih dipakai oleh transaksi mana pun. */
export function isCategoryUsed(
  categoryId: string,
  transactions: readonly Transaction[],
): boolean {
  return transactions.some((tx) => tx.categoryId === categoryId);
}
