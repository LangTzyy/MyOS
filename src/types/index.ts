/** Format tanggal kalender tanpa jam: "YYYY-MM-DD". */
export type ISODate = string;

/** Format timestamp ISO lengkap, mis. "2026-11-26T14:50:00.000Z". */
export type ISODateTime = string;

export type WalletType = "tunai" | "rekening";

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  /** Saldo awal dalam integer rupiah. Saldo saat ini dihitung dari initialBalance + transaksi. */
  initialBalance: number;
  color?: string;
  icon?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type CategoryType = "income" | "expense";

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon?: string;
  color?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type TransactionType = "income" | "expense" | "transfer";

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Nominal transaksi dalam integer rupiah. */
  amount: number;
  /** Tanggal transaksi dalam format "YYYY-MM-DD". */
  date: ISODate;
  walletId: string;
  /** Dompet tujuan, khusus untuk transaksi bertipe "transfer". */
  toWalletId?: string;
  /** Kategori transaksi, untuk "income" atau "expense". */
  categoryId?: string;
  note?: string;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
