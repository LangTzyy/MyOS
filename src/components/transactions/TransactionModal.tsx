import FormModal, { type Field } from "../ui/FormModal";
import { formatDateYYYYMMDD } from "../../lib/finance";
import { formatRupiah, parseRupiah } from "../../lib/money";
import { useTransactions, type NewTransactionInput } from "../../store/TransactionContext";
import type { Transaction, TransactionType } from "../../types";
import type { RefObject } from "react";

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: Transaction | null;
  initialValues?: NewTransactionInput | null;
  onDraftSaved?: () => void;
  defaultWalletId?: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

export default function TransactionModal({
  open,
  onClose,
  editing,
  initialValues,
  onDraftSaved,
  defaultWalletId,
  returnFocusRef,
}: Props) {
  const {
    wallets,
    categories,
    addTransaction,
    updateTransaction,
    getWalletBalance,
  } = useTransactions();

  const walletOptions: [string, string][] = wallets.map((w) => [w.id, w.name]);
  const defaultIncomeCat =
    categories.find((c) => c.type === "income")?.id ?? "";
  const defaultExpenseCat =
    categories.find((c) => c.type === "expense")?.id ?? "";

  const initialWalletId =
    editing?.walletId ?? initialValues?.walletId ?? defaultWalletId ?? walletOptions[0]?.[0] ?? "";

  const getFields = (values: Record<string, string>): Field[] => {
    const activeType =
      (values.type as TransactionType | undefined) ?? editing?.type ?? "expense";
    const matchingCategories = categories
      .filter((c) => c.type === (activeType === "income" ? "income" : "expense"))
      .map((c): [string, string] => [c.id, c.name]);

    return [
      {
        name: "type",
        label: "Tipe Transaksi",
        type: "select",
        options: [
          ["expense", "Pengeluaran"],
          ["income", "Pemasukan"],
          ["transfer", "Transfer"],
        ],
      value: editing?.type ?? initialValues?.type ?? "expense",
      },
      {
        name: "amount",
        label: "Nominal (Rp)",
        required: true,
        inputMode: "numeric",
        placeholder: "Contoh: 50000",
        value: editing ? String(editing.amount) : initialValues ? String(initialValues.amount) : "",
      },
      {
        name: "date",
        label: "Tanggal",
        type: "date",
        required: true,
        value: editing?.date ?? initialValues?.date ?? formatDateYYYYMMDD(new Date()),
      },
      {
        name: "walletId",
        label: activeType === "transfer" ? "Dompet Asal" : "Dompet",
        type: "select",
        required: true,
        options:
          walletOptions.length > 0
            ? walletOptions
            : [["", "— Belum ada dompet —"]],
        value: initialWalletId,
      },
      {
        name: "toWalletId",
        label: "Dompet Tujuan",
        type: "select",
        required: true,
        options:
          walletOptions.length > 0
            ? walletOptions
            : [["", "— Belum ada dompet —"]],
        value:
          editing?.toWalletId ??
          initialValues?.toWalletId ??
          wallets.find((w) => w.id !== initialWalletId)?.id ??
          walletOptions[0]?.[0] ??
          "",
        visible: (v) => v.type === "transfer",
      },
      {
        name: "categoryId",
        label: "Kategori",
        type: "select",
        required: true,
        options:
          matchingCategories.length > 0
            ? matchingCategories
            : [["", "— Belum ada kategori —"]],
        value:
          editing?.categoryId ??
          initialValues?.categoryId ??
          (activeType === "income" ? defaultIncomeCat : defaultExpenseCat),
        visible: (v) => v.type !== "transfer",
      },
      {
        name: "note",
        label: "Catatan (Opsional)",
        placeholder: "Contoh: Makan siang warteg",
        value: editing?.note ?? initialValues?.note ?? "",
      },
    ];
  };

  const handleFieldChange = (
    name: string,
    value: string,
    current: Record<string, string>,
  ): Record<string, string> => {
    if (name === "type") {
      if (value === "transfer") {
        const otherWallet =
          wallets.find((w) => w.id !== current.walletId)?.id ??
          current.walletId ??
          "";
        return { ...current, toWalletId: otherWallet };
      }
      const firstCat = categories.find((c) => c.type === value)?.id ?? "";
      return { ...current, categoryId: firstCat };
    }
    return current;
  };

  const validate = (v: Record<string, string>) => {
    const errs: Record<string, string> = {};
    const parsedAmount = parseRupiah(v.amount ?? "");
    if (!(v.amount ?? "").trim() || parsedAmount <= 0) {
      errs.amount = "Nominal harus berupa angka bulat lebih dari Rp 0.";
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date ?? "")) {
      errs.date = "Tanggal wajib diisi dengan format yang valid.";
    }
    if (!v.walletId) {
      errs.walletId = "Pilih dompet terlebih dahulu.";
    }
    if (v.type === "transfer") {
      if (wallets.length < 2) {
        errs.toWalletId =
          "Dibutuhkan minimal 2 dompet untuk melakukan transfer.";
      } else if (!v.toWalletId) {
        errs.toWalletId = "Dompet tujuan wajib dipilih.";
      } else if (v.toWalletId === v.walletId) {
        errs.toWalletId = "Dompet tujuan tidak boleh sama dengan dompet asal.";
      }
    } else if (!v.categoryId) {
      errs.categoryId = "Pilih kategori terlebih dahulu.";
    }
    return errs;
  };

  const getWarning = (v: Record<string, string>): string | null => {
    const type = v.type as TransactionType | undefined;
    if (type !== "expense" && type !== "transfer") return null;
    const sourceWalletId = v.walletId;
    if (!sourceWalletId) return null;
    const amount = parseRupiah(v.amount ?? "");
    if (amount <= 0) return null;

    let baseBalance = getWalletBalance(sourceWalletId);
    if (editing) {
      if (editing.type === "income" && editing.walletId === sourceWalletId) {
        baseBalance -= editing.amount;
      } else if (
        editing.type === "expense" &&
        editing.walletId === sourceWalletId
      ) {
        baseBalance += editing.amount;
      } else if (editing.type === "transfer") {
        if (editing.walletId === sourceWalletId) baseBalance += editing.amount;
        if (editing.toWalletId === sourceWalletId)
          baseBalance -= editing.amount;
      }
    }

    const projected = baseBalance - amount;
    if (projected < 0) {
      const walletName =
        wallets.find((w) => w.id === sourceWalletId)?.name ?? "ini";
      return `Peringatan: Saldo dompet "${walletName}" akan menjadi negatif (${formatRupiah(projected)}). Anda tetap dapat menyimpan transaksi ini.`;
    }
    return null;
  };

  const handleSubmit = async (v: Record<string, string>) => {
    const type = (v.type as TransactionType) || "expense";
    const payload = {
      type,
      amount: parseRupiah(v.amount),
      date: v.date,
      walletId: v.walletId,
      toWalletId: type === "transfer" ? v.toWalletId : undefined,
      categoryId: type === "transfer" ? undefined : v.categoryId,
      note: v.note?.trim() || undefined,
    };

    if (editing) {
      return updateTransaction(editing.id, payload);
    }
    const result = await addTransaction(payload);
    if (result.ok && initialValues) onDraftSaved?.();
    return result;
  };

  return (
    <FormModal
      open={open}
      onClose={onClose}
      title={editing ? "Ubah Transaksi" : "Tambah Transaksi"}
      submitLabel={editing ? "Simpan Perubahan" : "Simpan Transaksi"}
      fields={getFields}
      onFieldChange={handleFieldChange}
      validate={validate}
      warning={getWarning}
      onSubmit={handleSubmit}
      returnFocusRef={returnFocusRef}
    />
  );
}
