import { formatDateYYYYMMDD } from "../lib/finance";
import type { Category, Transaction, Wallet } from "../types";

export interface TransactionState {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
}

export function createSeedData(now: Date = new Date()): TransactionState {
  const nowIso = now.toISOString();

  const dateInMonth = (monthsAgo: number, preferredDay: number): string => {
    const start = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1);
    const daysInMonth = new Date(
      start.getFullYear(),
      start.getMonth() + 1,
      0,
    ).getDate();
    const maxDay =
      monthsAgo === 0 ? Math.min(now.getDate(), daysInMonth) : daysInMonth;
    const day = Math.max(1, Math.min(preferredDay, maxDay));
    return formatDateYYYYMMDD(
      new Date(start.getFullYear(), start.getMonth(), day),
    );
  };

  const wTunaiId = crypto.randomUUID();
  const wBcaId = crypto.randomUUID();
  const wBriId = crypto.randomUUID();

  const wallets: Wallet[] = [
    {
      id: wTunaiId,
      name: "Dompet Tunai",
      type: "tunai",
      initialBalance: 450_000,
      icon: "Banknote",
      color: "#10B981",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: wBcaId,
      name: "BCA",
      type: "rekening",
      initialBalance: 4_800_000,
      icon: "Landmark",
      color: "#3B82F6",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: wBriId,
      name: "BRI",
      type: "rekening",
      initialBalance: 2_150_000,
      icon: "Landmark",
      color: "#06B6D4",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const cGajiId = crypto.randomUUID();
  const cFreelanceId = crypto.randomUUID();
  const cBonusId = crypto.randomUUID();

  const cMakanId = crypto.randomUUID();
  const cTransportId = crypto.randomUUID();
  const cTagihanId = crypto.randomUUID();
  const cBelanjaId = crypto.randomUUID();
  const cHiburanId = crypto.randomUUID();
  const cKesehatanId = crypto.randomUUID();
  const cPendidikanId = crypto.randomUUID();

  const categories: Category[] = [
    {
      id: cGajiId,
      name: "Gaji",
      type: "income",
      icon: "Briefcase",
      color: "#10B981",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cFreelanceId,
      name: "Freelance",
      type: "income",
      icon: "Laptop",
      color: "#06B6D4",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cBonusId,
      name: "Bonus",
      type: "income",
      icon: "Gift",
      color: "#8B5CF6",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cMakanId,
      name: "Makan & Minuman",
      type: "expense",
      icon: "Utensils",
      color: "#F59E0B",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cTransportId,
      name: "Transportasi",
      type: "expense",
      icon: "Car",
      color: "#3B82F6",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cTagihanId,
      name: "Tagihan",
      type: "expense",
      icon: "Receipt",
      color: "#EF4444",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cBelanjaId,
      name: "Belanja",
      type: "expense",
      icon: "ShoppingBag",
      color: "#EC4899",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cHiburanId,
      name: "Hiburan",
      type: "expense",
      icon: "Film",
      color: "#A855F7",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cKesehatanId,
      name: "Kesehatan",
      type: "expense",
      icon: "HeartPulse",
      color: "#14B8A6",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: cPendidikanId,
      name: "Pendidikan",
      type: "expense",
      icon: "GraduationCap",
      color: "#6366F1",
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const tx = (
    type: Transaction["type"],
    amount: number,
    monthsAgo: number,
    day: number,
    walletId: string,
    note: string,
    opts?: { categoryId?: string; toWalletId?: string },
  ): Transaction => ({
    id: crypto.randomUUID(),
    type,
    amount,
    date: dateInMonth(monthsAgo, day),
    walletId,
    toWalletId: opts?.toWalletId,
    categoryId: opts?.categoryId,
    note,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  // 49 transaksi tersebar dalam 3 bulan terakhir (termasuk 4 transfer antar dompet)
  const transactions: Transaction[] = [
    // --- 2 bulan lalu ---
    tx("income", 7_500_000, 2, 1, wBcaId, "Gaji bulanan", { categoryId: cGajiId }),
    tx("transfer", 1_000_000, 2, 2, wBcaId, "Tarik tunai ATM", { toWalletId: wTunaiId }),
    tx("expense", 1_800_000, 2, 2, wBcaId, "Sewa tempat tinggal", { categoryId: cTagihanId }),
    tx("expense", 420_000, 2, 3, wBriId, "Bayar listrik PLN", { categoryId: cTagihanId }),
    tx("expense", 350_000, 2, 4, wBcaId, "Tagihan internet rumah", { categoryId: cTagihanId }),
    tx("expense", 25_000, 2, 5, wTunaiId, "Makan siang warteg", { categoryId: cMakanId }),
    tx("expense", 36_000, 2, 7, wTunaiId, "Ojek online ke kantor", { categoryId: cTransportId }),
    tx("expense", 650_000, 2, 9, wBcaId, "Belanja bulanan supermarket", { categoryId: cBelanjaId }),
    tx("expense", 185_000, 2, 11, wBcaId, "Makan siang bersama tim", { categoryId: cMakanId }),
    tx("income", 1_200_000, 2, 14, wBriId, "Freelance landing page", { categoryId: cFreelanceId }),
    tx("expense", 120_000, 2, 15, wTunaiId, "Isi bensin Pertamax", { categoryId: cTransportId }),
    tx("expense", 145_000, 2, 17, wBcaId, "Nonton bioskop akhir pekan", { categoryId: cHiburanId }),
    tx("expense", 280_000, 2, 19, wBriId, "Beli buku pemrograman", { categoryId: cPendidikanId }),
    tx("expense", 160_000, 2, 21, wTunaiId, "Beli vitamin & obat flu", { categoryId: cKesehatanId }),
    tx("expense", 495_000, 2, 23, wBcaId, "Belanja perlengkapan rumah", { categoryId: cBelanjaId }),
    tx("expense", 480_000, 2, 25, wTunaiId, "Makan harian & kopi sore", { categoryId: cMakanId }),
    tx("expense", 195_000, 2, 27, wTunaiId, "Servis & ganti oli motor", { categoryId: cTransportId }),

    // --- 1 bulan lalu ---
    tx("income", 7_500_000, 1, 1, wBcaId, "Gaji bulanan", { categoryId: cGajiId }),
    tx("transfer", 1_200_000, 1, 2, wBcaId, "Tarik tunai ATM BCA", { toWalletId: wTunaiId }),
    tx("transfer", 1_000_000, 1, 2, wBcaId, "Transfer simpanan ke BRI", { toWalletId: wBriId }),
    tx("expense", 1_800_000, 1, 3, wBcaId, "Sewa tempat tinggal", { categoryId: cTagihanId }),
    tx("expense", 435_000, 1, 4, wBriId, "Bayar listrik PLN", { categoryId: cTagihanId }),
    tx("expense", 350_000, 1, 5, wBcaId, "Tagihan internet & Wi-Fi", { categoryId: cTagihanId }),
    tx("expense", 32_000, 1, 6, wTunaiId, "Makan siang nasi padang", { categoryId: cMakanId }),
    tx("expense", 45_000, 1, 8, wTunaiId, "Ojek online", { categoryId: cTransportId }),
    tx("expense", 720_000, 1, 10, wBcaId, "Belanja kebutuhan bulanan", { categoryId: cBelanjaId }),
    tx("income", 1_150_000, 1, 13, wBriId, "Freelance integrasi API", { categoryId: cFreelanceId }),
    tx("expense", 510_000, 1, 15, wTunaiId, "Makan siang harian & jajan", { categoryId: cMakanId }),
    tx("expense", 250_000, 1, 17, wBcaId, "Langganan kursus online", { categoryId: cPendidikanId }),
    tx("expense", 175_000, 1, 19, wBcaId, "Hiburan akhir pekan", { categoryId: cHiburanId }),
    tx("expense", 310_000, 1, 21, wBriId, "Cek kesehatan & obat", { categoryId: cKesehatanId }),
    tx("income", 600_000, 1, 23, wBcaId, "Bonus kinerja bulanan", { categoryId: cBonusId }),
    tx("expense", 145_000, 1, 25, wTunaiId, "Bensin & parkir bulanan", { categoryId: cTransportId }),
    tx("expense", 540_000, 1, 27, wBcaId, "Beli kemeja kerja & sepatu", { categoryId: cBelanjaId }),
    tx("expense", 460_000, 1, 28, wBcaId, "Makan malam keluarga", { categoryId: cMakanId }),

    // --- Bulan berjalan ---
    tx("income", 7_500_000, 0, 1, wBcaId, "Gaji bulanan", { categoryId: cGajiId }),
    tx("transfer", 1_100_000, 0, 2, wBcaId, "Tarik tunai ATM", { toWalletId: wTunaiId }),
    tx("expense", 1_800_000, 0, 2, wBcaId, "Sewa tempat tinggal", { categoryId: cTagihanId }),
    tx("expense", 440_000, 0, 3, wBriId, "Bayar listrik PLN", { categoryId: cTagihanId }),
    tx("expense", 350_000, 0, 4, wBcaId, "Tagihan internet rumah", { categoryId: cTagihanId }),
    tx("expense", 28_000, 0, 5, wTunaiId, "Makan siang warteg", { categoryId: cMakanId }),
    tx("expense", 42_000, 0, 6, wTunaiId, "Ojek online", { categoryId: cTransportId }),
    tx("expense", 680_000, 0, 8, wBcaId, "Belanja bulanan Indomaret", { categoryId: cBelanjaId }),
    tx("expense", 450_000, 0, 10, wTunaiId, "Makan siang & kopi minggu ini", { categoryId: cMakanId }),
    tx("income", 900_000, 0, 12, wBriId, "Freelance audit antarmuka", { categoryId: cFreelanceId }),
    tx("expense", 190_000, 0, 14, wBcaId, "Tiket film & camilan", { categoryId: cHiburanId }),
    tx("expense", 130_000, 0, 16, wTunaiId, "Isi bensin motor & parkir", { categoryId: cTransportId }),
    tx("expense", 225_000, 0, 18, wBriId, "Suplemen & periksa gigi", { categoryId: cKesehatanId }),
    tx("expense", 260_000, 0, 20, wBcaId, "Workshop pengembangan web", { categoryId: cPendidikanId }),
    tx("expense", 514_000, 0, 22, wBcaId, "Beli perlengkapan kerja", { categoryId: cBelanjaId }),
    tx("expense", 380_000, 0, 24, wTunaiId, "Makan malam & jajanan harian", { categoryId: cMakanId }),
  ];

  return { wallets, categories, transactions };
}
