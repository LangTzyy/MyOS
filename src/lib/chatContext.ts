import { computeWalletBalance, getExpenseByCategory, getTotals } from "./finance";
import type { Category, Transaction, Wallet } from "../types";

const MAX_CONTEXT_CHARS = 7_900;

export function getWibDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function getRecentPeriods(today: string): string[] {
  const [year, month] = today.slice(0, 7).split("-").map(Number);
  return [0, 1, 2].map((offset) => {
    const date = new Date(Date.UTC(year, month - 1 - offset, 1));
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

export function buildChatContext(
  wallets: readonly Wallet[],
  categories: readonly Category[],
  transactions: readonly Transaction[],
): string {
  const today = getWibDate();
  const periods = getRecentPeriods(today);
  const lines = [
    `Tanggal hari ini (WIB): ${today}`,
    "Dompet (saldo saat ini dalam rupiah):",
    ...wallets.map(
      (wallet) =>
        `- id=${wallet.id}; nama=${wallet.name}; tipe=${wallet.type}; saldo=${computeWalletBalance(wallet, transactions)}`,
    ),
    "Kategori (id, nama, tipe):",
    ...categories.map(
      (category) =>
        `- id=${category.id}; nama=${category.name}; tipe=${category.type}`,
    ),
    "Ringkasan bulanan (rupiah; transfer tidak dihitung):",
  ];

  for (const period of periods) {
    const totals = getTotals(transactions, period);
    lines.push(
      `${period}: pemasukan=${totals.income}; pengeluaran=${totals.expense}; selisih=${totals.net}`,
      `Pengeluaran per kategori ${period}:`,
    );
    const expenseByCategory = getExpenseByCategory(
      transactions,
      categories,
      period,
    );
    for (const item of expenseByCategory) {
      const category = categories.find((candidate) => candidate.id === item.categoryId);
      lines.push(`- ${category?.name ?? item.categoryId} (${item.categoryId}): ${item.amount}`);
    }
  }

  let result = "";
  let truncated = false;
  for (const line of lines) {
    const next = result ? `${result}\n${line}` : line;
    if (next.length > MAX_CONTEXT_CHARS - 60) {
      truncated = true;
      continue;
    }
    result = next;
  }
  return truncated ? `${result}\n[Data konteks lainnya dipotong agar tetap ringkas.]` : result;
}
