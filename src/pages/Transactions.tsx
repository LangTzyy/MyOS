import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ChevronDown,
  ChevronUp,
  Filter,
  Pencil,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import TransactionModal from "../components/transactions/TransactionModal";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import PageHeader from "../components/ui/PageHeader";
import {
  formatMonthLabel,
  getAvailablePeriods,
  getTotals,
} from "../lib/finance";
import { DynamicIcon } from "../lib/icons";
import { formatRupiah } from "../lib/money";
import { useTransactions } from "../store/TransactionContext";
import type { Transaction, TransactionType } from "../types";

const TYPE_LABEL: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

function formatDisplayDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function Transactions() {
  const { transactions, wallets, categories, deleteTransaction } =
    useTransactions();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialDompet = searchParams.get("dompet") ?? "ALL";

  const [period, setPeriod] = useState<string>("ALL");
  const [walletFilter, setWalletFilter] = useState<string>(initialDompet);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [query, setQuery] = useState<string>("");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const paramWallet = searchParams.get("dompet");
    if (paramWallet) {
      setWalletFilter(paramWallet);
    }
  }, [searchParams]);

  const walletMap = useMemo(
    () => new Map(wallets.map((w) => [w.id, w])),
    [wallets],
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );
  const periods = useMemo(
    () => getAvailablePeriods(transactions),
    [transactions],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (period !== "ALL" && !tx.date.startsWith(period)) return false;
        if (
          walletFilter !== "ALL" &&
          tx.walletId !== walletFilter &&
          tx.toWalletId !== walletFilter
        ) {
          return false;
        }
        if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
        if (categoryFilter !== "ALL" && tx.categoryId !== categoryFilter) {
          return false;
        }
        if (q) {
          const catName = tx.categoryId
            ? (categoryMap.get(tx.categoryId)?.name ?? "")
            : "";
          const wName = walletMap.get(tx.walletId)?.name ?? "";
          const toWName = tx.toWalletId
            ? (walletMap.get(tx.toWalletId)?.name ?? "")
            : "";
          const haystack =
            `${tx.note ?? ""} ${catName} ${wName} ${toWName}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        return dateCmp !== 0 ? dateCmp : b.createdAt.localeCompare(a.createdAt);
      });
  }, [
    transactions,
    period,
    walletFilter,
    typeFilter,
    categoryFilter,
    query,
    categoryMap,
    walletMap,
  ]);

  const summary = useMemo(() => getTotals(filtered), [filtered]);

  const hasActiveFilters =
    period !== "ALL" ||
    walletFilter !== "ALL" ||
    typeFilter !== "ALL" ||
    categoryFilter !== "ALL" ||
    query.trim() !== "";

  const resetFilters = () => {
    setPeriod("ALL");
    setWalletFilter("ALL");
    setTypeFilter("ALL");
    setCategoryFilter("ALL");
    setQuery("");
    if (searchParams.has("dompet")) {
      setSearchParams({});
    }
  };

  const handleWalletFilterChange = (val: string) => {
    setWalletFilter(val);
    if (val === "ALL") {
      if (searchParams.has("dompet")) setSearchParams({});
    } else {
      setSearchParams({ dompet: val });
    }
  };

  const openCreate = (event: React.MouseEvent<HTMLButtonElement>) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (
    tx: Transaction,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(tx);
    setModalOpen(true);
  };

  const canAddTransaction = wallets.length > 0 && categories.length > 0;

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Transaksi"
        sub="Catat pemasukan, pengeluaran, dan transfer antar dompet."
        action={canAddTransaction ? "Tambah Transaksi" : undefined}
        onAction={openCreate}
      />

      {!canAddTransaction && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-500">
          {wallets.length === 0 ? (
            <>
              Belum ada dompet.{" "}
              <Link to="/dompet" className="font-medium underline">
                Tambahkan dompet terlebih dahulu
              </Link>{" "}
              sebelum mencatat transaksi.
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">Total Pemasukan</div>
          <div className="mt-1.5 truncate whitespace-nowrap text-[clamp(0.9rem,4vw,1.125rem)] font-semibold tabular-nums text-accent">
            {formatRupiah(summary.income)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">Total Pengeluaran</div>
          <div className="mt-1.5 truncate whitespace-nowrap text-[clamp(0.9rem,4vw,1.125rem)] font-semibold tabular-nums text-red-500">
            {formatRupiah(summary.expense)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">Selisih Bersih</div>
          <div
            className={`mt-1.5 truncate whitespace-nowrap text-[clamp(0.9rem,4vw,1.125rem)] font-semibold tabular-nums ${
              summary.net < 0 ? "text-red-500" : ""
            }`}
          >
            {formatRupiah(summary.net)}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-surface p-3 sm:p-4">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="transaction-filters"
          className="flex h-11 w-full items-center justify-between rounded-lg px-2 text-sm font-medium text-fg hover:bg-elevated lg:hidden"
        >
          <span className="inline-flex items-center gap-2">
            <Filter size={16} aria-hidden="true" />
            Filter
            {hasActiveFilters && (
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-xs text-accent">
                Aktif
              </span>
            )}
          </span>
          {filtersOpen ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </button>
        <div
          id="transaction-filters"
          className={`gap-3 ${filtersOpen ? "grid" : "hidden"} lg:grid lg:grid-cols-6`}
        >
          <label className="relative flex items-center lg:col-span-2">
            <Search size={15} className="absolute left-3 text-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari deskripsi, kategori, atau dompet…"
              aria-label="Cari transaksi"
              className="h-11 w-full rounded-lg border border-line bg-bg pl-9 pr-3 text-base outline-none placeholder:text-muted focus:border-accent"
            />
          </label>
          <select
            aria-label="Filter bulan"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="h-11 min-w-0 rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
          >
            <option value="ALL">Semua Bulan</option>
            {periods.map((p) => (
              <option key={p} value={p}>
                {formatMonthLabel(p)}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter dompet"
            value={walletFilter}
            onChange={(e) => handleWalletFilterChange(e.target.value)}
            className="h-11 min-w-0 rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
          >
            <option value="ALL">Semua Dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2 lg:col-span-2">
            <select
              aria-label="Filter tipe"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
            >
              <option value="ALL">Semua Tipe</option>
              <option value="income">Pemasukan</option>
              <option value="expense">Pengeluaran</option>
              <option value="transfer">Transfer</option>
            </select>
            <select
              aria-label="Filter kategori"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-11 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
            >
              <option value="ALL">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {hasActiveFilters && (
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
            <span>Menampilkan {filtered.length} transaksi</span>
            <button
              type="button"
              onClick={resetFilters}
              className="flex min-h-11 items-center gap-1 text-accent hover:underline"
            >
              <RotateCcw size={12} />
              Reset filter
            </button>
          </div>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-14 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-elevated text-accent">
            <ArrowLeftRight size={20} />
          </div>
          <h2 className="mt-3 text-sm font-medium">
            {transactions.length === 0
              ? "Belum ada transaksi"
              : "Tidak ada transaksi yang cocok"}
          </h2>
          <p className="mt-1 max-w-sm text-xs text-muted">
            {transactions.length === 0
              ? "Mulai catat pemasukan, pengeluaran, atau transfer antar dompet Anda."
              : "Coba ubah kata kunci pencarian atau reset filter yang aktif."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 h-11 rounded-lg border border-line px-4 text-sm hover:bg-elevated"
            >
              Reset Filter
            </button>
          ) : (
            canAddTransaction && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90"
              >
                + Tambah Transaksi
              </button>
            )
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Tanggal</th>
                  <th className="px-4 py-3 font-medium">Catatan</th>
                  <th className="px-4 py-3 font-medium">Kategori / Tipe</th>
                  <th className="px-4 py-3 font-medium">Dompet</th>
                  <th className="px-4 py-3 text-right font-medium">Nominal</th>
                  <th className="px-4 py-3 text-right font-medium">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((tx) => {
                  const cat = tx.categoryId
                    ? categoryMap.get(tx.categoryId)
                    : undefined;
                  const wallet = walletMap.get(tx.walletId);
                  const toWallet = tx.toWalletId
                    ? walletMap.get(tx.toWalletId)
                    : undefined;

                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-elevated/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-sub tabular-nums">
                        {formatDisplayDate(tx.date)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-elevated"
                            style={{
                              color:
                                tx.type === "transfer" ? undefined : cat?.color,
                            }}
                          >
                            {tx.type === "transfer" ? (
                              <ArrowLeftRight
                                size={14}
                                className="text-muted"
                              />
                            ) : (
                              <DynamicIcon name={cat?.icon} size={14} />
                            )}
                          </span>
                          <span className="font-medium">
                            {tx.note || cat?.name || TYPE_LABEL[tx.type]}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-sub">
                        {tx.type === "transfer" ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-elevated px-2 py-0.5 text-sub">
                            <ArrowLeftRight size={11} />
                            Transfer
                          </span>
                        ) : (
                          <span>{cat?.name ?? TYPE_LABEL[tx.type]}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-sub">
                        {tx.type === "transfer"
                          ? `${wallet?.name ?? "—"} → ${toWallet?.name ?? "—"}`
                          : (wallet?.name ?? "—")}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums ${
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
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(event) => openEdit(tx, event)}
                            aria-label="Ubah transaksi"
                            className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={(event) => {
                              deleteTriggerRef.current = event.currentTarget;
                              setDeleting(tx);
                            }}
                            aria-label="Hapus transaksi"
                            className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-red-500"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="divide-y divide-line lg:hidden">
            {filtered.map((tx) => {
              const cat = tx.categoryId
                ? categoryMap.get(tx.categoryId)
                : undefined;
              const wallet = walletMap.get(tx.walletId);
              const toWallet = tx.toWalletId
                ? walletMap.get(tx.toWalletId)
                : undefined;

              return (
                <li key={tx.id} className="p-3.5 sm:p-4">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <span className="shrink-0 whitespace-nowrap text-xs text-sub tabular-nums">
                      {formatDisplayDate(tx.date)}
                    </span>
                    <span className="inline-flex min-w-0 max-w-[60%] items-center gap-1.5 truncate rounded-md bg-elevated px-2 py-1 text-xs text-sub">
                      <span
                        className="grid h-5 w-5 shrink-0 place-items-center rounded bg-surface"
                        style={{
                          color:
                            tx.type === "transfer" ? undefined : cat?.color,
                        }}
                      >
                        {tx.type === "transfer" ? (
                          <ArrowLeftRight size={12} aria-hidden="true" />
                        ) : (
                          <DynamicIcon name={cat?.icon} size={12} />
                        )}
                      </span>
                      <span className="truncate">
                        {tx.type === "transfer"
                          ? "Transfer"
                          : cat?.name ?? TYPE_LABEL[tx.type]}
                      </span>
                    </span>
                  </div>
                  <div className="mt-2 flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">
                        {tx.note || cat?.name || TYPE_LABEL[tx.type]}
                      </div>
                      <div className="mt-0.5 truncate text-xs text-muted">
                        {tx.type === "transfer"
                          ? `${wallet?.name ?? "—"} → ${toWallet?.name ?? "—"}`
                          : wallet?.name ?? "—"}
                      </div>
                    </div>
                    <div className="max-w-[52%] shrink-0 text-right">
                      <div
                        className={`truncate whitespace-nowrap text-[clamp(0.75rem,4vw,0.875rem)] font-medium tabular-nums ${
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
                      <div className="mt-1 flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={(event) => openEdit(tx, event)}
                          aria-label="Ubah transaksi"
                          className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            deleteTriggerRef.current = event.currentTarget;
                            setDeleting(tx);
                          }}
                          aria-label="Hapus transaksi"
                          className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-red-500"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
        defaultWalletId={walletFilter !== "ALL" ? walletFilter : undefined}
        returnFocusRef={modalTriggerRef}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        returnFocusRef={deleteTriggerRef}
        title="Hapus Transaksi"
        description={
          deleting
            ? `Apakah Anda yakin ingin menghapus transaksi "${deleting.note || TYPE_LABEL[deleting.type]}" sebesar ${formatRupiah(deleting.amount)}?`
            : ""
        }
        onConfirm={() =>
          deleting ? deleteTransaction(deleting.id) : undefined
        }
      />
    </div>
  );
}
