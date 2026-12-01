import { useRef, useState } from "react";
import {
  ArrowRight,
  Pencil,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import FormModal, { type Field } from "../components/ui/FormModal";
import PageHeader from "../components/ui/PageHeader";
import { isWalletUsed } from "../lib/finance";
import {
  COLOR_OPTIONS,
  DynamicIcon,
  WALLET_ICON_OPTIONS,
} from "../lib/icons";
import { formatRupiah, parseRupiah } from "../lib/money";
import { useTransactions } from "../store/TransactionContext";
import type { Wallet, WalletType } from "../types";

const WALLET_TYPE_LABEL: Record<WalletType, string> = {
  tunai: "Tunai",
  rekening: "Rekening",
};

const WALLET_TYPE_OPTIONS: [string, string][] = [
  ["tunai", "Tunai"],
  ["rekening", "Rekening"],
];

export default function Wallets() {
  const {
    wallets,
    transactions,
    addWallet,
    updateWallet,
    deleteWallet,
    getWalletBalance,
    getTotalBalance,
  } = useTransactions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Wallet | null>(null);
  const [deleting, setDeleting] = useState<Wallet | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);

  const totalBalance = getTotalBalance();

  const openCreate = (event: React.MouseEvent<HTMLButtonElement>) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (
    wallet: Wallet,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(wallet);
    setModalOpen(true);
  };

  const openDelete = (
    wallet: Wallet,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    deleteTriggerRef.current = event.currentTarget;
    setDeleteError(
      isWalletUsed(wallet.id, transactions)
        ? `Dompet "${wallet.name}" tidak dapat dihapus karena masih memiliki transaksi terkait. Hapus atau pindahkan transaksinya terlebih dahulu.`
        : null,
    );
    setDeleting(wallet);
  };

  const fields: Field[] = [
    {
      name: "name",
      label: "Nama Dompet",
      required: true,
      placeholder: "Contoh: Dompet Tunai, BCA, BRI",
      value: editing?.name ?? "",
    },
    {
      name: "type",
      label: "Jenis Dompet",
      type: "select",
      options: WALLET_TYPE_OPTIONS,
      value: editing?.type ?? "tunai",
    },
    {
      name: "initialBalance",
      label: "Saldo Awal (Rp)",
      required: true,
      inputMode: "numeric",
      placeholder: "Contoh: 500000",
      value: editing ? String(editing.initialBalance) : "0",
    },
    {
      name: "icon",
      label: "Ikon",
      type: "select",
      options: WALLET_ICON_OPTIONS,
      value: editing?.icon ?? "Banknote",
    },
    {
      name: "color",
      label: "Warna",
      type: "select",
      options: COLOR_OPTIONS,
      value: editing?.color ?? "#10B981",
    },
  ];

  const validate = (v: Record<string, string>) => {
    const errs: Record<string, string> = {};
    const raw = (v.initialBalance ?? "").trim();
    const parsed = parseRupiah(raw);
    if (!raw || !/\d/.test(raw)) {
      errs.initialBalance = "Saldo awal wajib diisi.";
    } else if (!Number.isInteger(parsed) || parsed < 0) {
      errs.initialBalance = "Saldo awal harus berupa bilangan bulat ≥ 0.";
    }
    return errs;
  };

  const handleSubmit = async (v: Record<string, string>) => {
    const payload = {
      name: v.name.trim(),
      type: (v.type as WalletType) || "tunai",
      initialBalance: parseRupiah(v.initialBalance),
      icon: v.icon || "Banknote",
      color: v.color || "#10B981",
    };

    if (editing) {
      return updateWallet(editing.id, payload);
    }
    return addWallet(payload);
  };

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Dompet"
        sub="Pantau posisi uang tunai dan rekening bank Anda."
        action="Tambah Dompet"
        onAction={openCreate}
      />

      <div className="rounded-xl border border-line bg-surface p-5">
        <div className="text-xs text-muted">Total Saldo Seluruh Dompet</div>
        <div
          className={`mt-1.5 truncate text-[clamp(1.25rem,6vw,1.5rem)] font-semibold tracking-tight tabular-nums whitespace-nowrap ${
            totalBalance < 0 ? "text-red-500" : ""
          }`}
        >
          {formatRupiah(totalBalance)}
        </div>
        <div className="mt-1 text-xs text-sub">
          {wallets.length} dompet terdaftar · klik kartu dompet untuk melihat
          riwayat transaksinya
        </div>
      </div>

      {wallets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-14 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-elevated text-accent">
            <WalletIcon size={20} />
          </div>
          <h2 className="mt-3 text-sm font-medium">Belum ada dompet</h2>
          <p className="mt-1 max-w-sm text-xs text-muted">
            Tambahkan dompet tunai atau rekening bank untuk mulai mencatat di
            mana uang Anda berada.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 h-11 rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90"
          >
            + Tambah Dompet
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {wallets.map((w) => {
            const currentBalance = getWalletBalance(w.id);
            const txCount = transactions.filter(
              (t) => t.walletId === w.id || t.toWalletId === w.id,
            ).length;

            return (
              <div
                key={w.id}
                className="group flex min-w-0 flex-col justify-between rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent/50 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/transaksi?dompet=${w.id}`}
                    className="flex min-w-0 flex-1 items-center gap-3"
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-line bg-elevated"
                      style={{ color: w.color ?? "#10B981" }}
                    >
                      <DynamicIcon name={w.icon ?? "Banknote"} size={18} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate font-medium group-hover:text-accent">
                        {w.name}
                      </h2>
                      <span className="text-xs text-muted">
                        {WALLET_TYPE_LABEL[w.type]}
                      </span>
                    </div>
                  </Link>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={(event) => openEdit(w, event)}
                      aria-label={`Ubah ${w.name}`}
                      className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => openDelete(w, event)}
                      aria-label={`Hapus ${w.name}`}
                      className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-red-500"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <Link
                  to={`/transaksi?dompet=${w.id}`}
                  className="mt-5 block"
                >
                  <div className="text-xs text-muted">Saldo saat ini</div>
                  <div
                    className={`mt-0.5 max-w-full truncate text-[clamp(1rem,5vw,1.25rem)] font-semibold tracking-tight tabular-nums whitespace-nowrap ${
                      currentBalance < 0 ? "text-red-500" : ""
                    }`}
                  >
                    {formatRupiah(currentBalance)}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
                    <span className="min-w-0 truncate">Saldo awal: {formatRupiah(w.initialBalance)}</span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-sub group-hover:text-accent">
                      {txCount} transaksi
                      <ArrowRight size={12} />
                    </span>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <FormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Ubah Dompet" : "Tambah Dompet"}
        submitLabel={editing ? "Simpan Perubahan" : "Simpan Dompet"}
        fields={fields}
        validate={validate}
        onSubmit={handleSubmit}
        returnFocusRef={modalTriggerRef}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        returnFocusRef={deleteTriggerRef}
        title="Hapus Dompet"
        description={
          deleting
            ? `Apakah Anda yakin ingin menghapus dompet "${deleting.name}"? Tindakan ini tidak dapat dibatalkan.`
            : ""
        }
        blockedMessage={deleteError}
        onConfirm={() =>
          deleting ? deleteWallet(deleting.id) : undefined
        }
      />
    </div>
  );
}
