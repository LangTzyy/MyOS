import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Scale,
  Wallet as WalletIcon,
} from "lucide-react";
import TransactionModal from "../components/transactions/TransactionModal";
import PageHeader from "../components/ui/PageHeader";
import Section from "../components/ui/Section";
import {
  formatMonthLabel,
  formatPeriodYYYYMM,
  getTotals,
} from "../lib/finance";
import { DynamicIcon } from "../lib/icons";
import { formatRupiah } from "../lib/money";
import { useTransactions } from "../store/TransactionContext";

function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Dashboard() {
  const {
    wallets,
    categories,
    transactions,
    getWalletBalance,
    getTotalBalance,
  } = useTransactions();
  const [modalOpen, setModalOpen] = useState(false);
  const modalTriggerRef = useRef<HTMLElement | null>(null);

  const openTransactionModal = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    modalTriggerRef.current = event.currentTarget;
    setModalOpen(true);
  };

  const currentPeriod = formatPeriodYYYYMM(new Date());
  const totalBalance = getTotalBalance();
  const monthly = useMemo(
    () => getTotals(transactions, currentPeriod),
    [transactions, currentPeriod],
  );

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const recentTransactions = useMemo(
    () =>
      [...transactions]
        .sort((a, b) => {
          const d = b.date.localeCompare(a.date);
          return d !== 0 ? d : b.createdAt.localeCompare(a.createdAt);
        })
        .slice(0, 5),
    [transactions],
  );

  const canAddTransaction = wallets.length > 0 && categories.length > 0;

  const cards = [
    {
      label: "Total Saldo (Semua Dompet)",
      value: formatRupiah(totalBalance),
      icon: WalletIcon,
      tone: totalBalance < 0 ? "text-red-500" : "text-fg",
    },
    {
      label: "Pemasukan Bulan Ini",
      value: formatRupiah(monthly.income),
      icon: ArrowDownLeft,
      tone: "text-accent",
    },
    {
      label: "Pengeluaran Bulan Ini",
      value: formatRupiah(monthly.expense),
      icon: ArrowUpRight,
      tone: "text-red-500",
    },
    {
      label: "Selisih Bulan Ini",
      value: formatRupiah(monthly.net),
      icon: Scale,
      tone: monthly.net < 0 ? "text-red-500" : "text-accent",
    },
  ];

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Dashboard"
        sub={`Ringkasan saldo & arus kas · ${formatMonthLabel(currentPeriod)}`}
        action={canAddTransaction ? "Tambah Transaksi" : undefined}
        onAction={openTransactionModal}
      />

      {!canAddTransaction && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-500">
          {wallets.length === 0 ? (
            <>
              Belum ada dompet.{" "}
              <Link to="/dompet" className="font-medium underline">
                Tambahkan dompet terlebih dahulu
              </Link>{" "}
              untuk mulai mencatat transaksi.
            </>
          ) : (
            <>
              Belum ada kategori transaksi.{" "}
              <Link to="/pengaturan" className="font-medium underline">
                Tambahkan kategori di Pengaturan
              </Link>{" "}
              terlebih dahulu.
            </>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="min-w-0 rounded-xl border border-line bg-surface p-3 transition-colors hover:border-muted/40 sm:p-4"
          >
            <div className="flex min-w-0 items-center justify-between gap-1.5 text-muted">
              <span className="min-w-0 truncate text-[11px] sm:text-xs">{card.label}</span>
              <card.icon size={15} className="shrink-0" aria-hidden="true" />
            </div>
            <div
              className={`mt-2.5 max-w-full truncate whitespace-nowrap text-[clamp(1rem,5vw,1.25rem)] font-semibold tracking-tight tabular-nums ${card.tone}`}
            >
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <Section
          title="Saldo per Dompet"
          className="lg:col-span-2"
          action={
            <Link to="/dompet" className="text-xs text-muted hover:text-accent">
              Kelola dompet →
            </Link>
          }
        >
          {wallets.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted">
              Belum ada dompet.{" "}
              <Link to="/dompet" className="text-accent underline">
                Tambah dompet
              </Link>
              .
            </div>
          ) : (
            <ul className="-my-1 divide-y divide-line">
              {wallets.map((w) => {
                const balance = getWalletBalance(w.id);
                return (
                  <li key={w.id}>
                    <Link
                      to={`/transaksi?dompet=${w.id}`}
                      className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-accent"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-elevated"
                          style={{ color: w.color ?? "#10B981" }}
                        >
                          <DynamicIcon
                            name={w.icon ?? "Banknote"}
                            size={15}
                          />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate font-medium">{w.name}</div>
                          <div className="text-[11px] text-muted">
                            {w.type === "tunai" ? "Tunai" : "Rekening"}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 font-medium tabular-nums ${
                          balance < 0 ? "text-red-500" : ""
                        }`}
                      >
                        {formatRupiah(balance)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section
          title="5 Transaksi Terakhir"
          className="lg:col-span-3"
          action={
            <Link
              to="/transaksi"
              className="text-xs text-muted hover:text-accent"
            >
              Lihat semua →
            </Link>
          }
        >
          {recentTransactions.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium">Belum ada transaksi</p>
              <p className="mt-1 text-xs text-muted">
                Catat pemasukan, pengeluaran, atau transfer pertama Anda.
              </p>
              {canAddTransaction && (
                <button
                  type="button"
                  onClick={openTransactionModal}
                  className="mt-4 h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90"
                >
                  + Tambah Transaksi
                </button>
              )}
            </div>
          ) : (
            <ul className="-my-1 space-y-2">
              {recentTransactions.map((tx) => {
                const cat = tx.categoryId
                  ? categoryMap.get(tx.categoryId)
                  : undefined;
                const wallet = walletMap.get(tx.walletId);
                const toWallet = tx.toWalletId
                  ? walletMap.get(tx.toWalletId)
                  : undefined;

                return (
                  <li
                    key={tx.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-elevated/40 px-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-elevated"
                        style={{
                          color:
                            tx.type === "transfer" ? undefined : cat?.color,
                        }}
                      >
                        {tx.type === "transfer" ? (
                          <ArrowLeftRight size={14} className="text-muted" />
                        ) : (
                          <DynamicIcon name={cat?.icon} size={14} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                          {tx.note ||
                            cat?.name ||
                            (tx.type === "transfer"
                              ? "Transfer antar dompet"
                              : tx.type === "income"
                                ? "Pemasukan"
                                : "Pengeluaran")}
                        </div>
                        <div className="truncate text-xs text-muted">
                          {formatShortDate(tx.date)} ·{" "}
                          {tx.type === "transfer"
                            ? `${wallet?.name ?? "—"} → ${toWallet?.name ?? "—"}`
                            : `${cat?.name ?? "—"} · ${wallet?.name ?? "—"}`}
                        </div>
                      </div>
                    </div>
                    <div
                      className={`shrink-0 whitespace-nowrap text-[clamp(0.75rem,3.8vw,0.875rem)] font-medium tabular-nums ${
                        tx.type === "income"
                          ? "text-accent"
                          : tx.type === "expense"
                            ? "text-red-500"
                            : "text-fg"
                      }`}
                    >
                      {tx.type === "income"
                        ? "+"
                        : tx.type === "expense"
                          ? "-"
                          : ""}
                      {formatRupiah(tx.amount)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        returnFocusRef={modalTriggerRef}
      />
    </div>
  );
}
