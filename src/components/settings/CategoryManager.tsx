import { useRef, useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import ConfirmDialog from "../ui/ConfirmDialog";
import FormModal, { type Field } from "../ui/FormModal";
import { isCategoryUsed } from "../../lib/finance";
import {
  CATEGORY_ICON_OPTIONS,
  COLOR_OPTIONS,
  DynamicIcon,
} from "../../lib/icons";
import { useTransactions } from "../../store/TransactionContext";
import type { Category, CategoryType } from "../../types";

export default function CategoryManager() {
  const {
    categories,
    transactions,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useTransactions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const modalTriggerRef = useRef<HTMLElement | null>(null);
  const deleteTriggerRef = useRef<HTMLElement | null>(null);

  const openCreate = (event: React.MouseEvent<HTMLButtonElement>) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(null);
    setModalOpen(true);
  };

  const openEdit = (
    cat: Category,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    modalTriggerRef.current = event.currentTarget;
    setEditing(cat);
    setModalOpen(true);
  };

  const openDelete = (
    cat: Category,
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    deleteTriggerRef.current = event.currentTarget;
    setDeleteError(
      isCategoryUsed(cat.id, transactions)
        ? `Kategori "${cat.name}" tidak dapat dihapus karena masih dipakai oleh transaksi.`
        : null,
    );
    setDeleting(cat);
  };

  const fields: Field[] = [
    {
      name: "name",
      label: "Nama Kategori",
      required: true,
      placeholder: "Contoh: Makan & Minuman, Gaji",
      value: editing?.name ?? "",
    },
    {
      name: "type",
      label: "Jenis Kategori",
      type: "select",
      options: [
        ["expense", "Pengeluaran"],
        ["income", "Pemasukan"],
      ],
      value: editing?.type ?? "expense",
    },
    {
      name: "icon",
      label: "Ikon",
      type: "select",
      options: CATEGORY_ICON_OPTIONS,
      value: editing?.icon ?? "Tag",
    },
    {
      name: "color",
      label: "Warna",
      type: "select",
      options: COLOR_OPTIONS,
      value: editing?.color ?? "#10B981",
    },
  ];

  const handleSubmit = async (v: Record<string, string>) => {
    const payload = {
      name: v.name.trim(),
      type: (v.type as CategoryType) || "expense",
      icon: v.icon || "Tag",
      color: v.color || "#10B981",
    };
    if (editing) {
      return updateCategory(editing.id, payload);
    }
    return addCategory(payload);
  };

  const incomeCategories = categories.filter((c) => c.type === "income");
  const expenseCategories = categories.filter((c) => c.type === "expense");

  const renderGroup = (title: string, items: Category[]) => (
    <div className="space-y-2">
      <h3 className="text-xs font-medium uppercase tracking-wider text-muted">
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-line px-4 py-5 text-center text-xs text-muted">
          Belum ada kategori {title.toLowerCase()}.
        </div>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {items.map((cat) => (
            <li
              key={cat.id}
              className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-elevated"
                  style={{ color: cat.color ?? "#10B981" }}
                >
                  <DynamicIcon name={cat.icon ?? "Tag"} size={14} />
                </span>
                <span className="truncate">{cat.name}</span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={(event) => openEdit(cat, event)}
                  aria-label={`Ubah kategori ${cat.name}`}
                  className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
                >
                  <Pencil size={14} />
                </button>
                <button
                  type="button"
                  onClick={(event) => openDelete(cat, event)}
                  aria-label={`Hapus kategori ${cat.name}`}
                  className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-red-500"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <section className="rounded-xl border border-line bg-surface p-5">
      <div className="mb-4 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <h2 className="text-sm font-medium">Kategori Transaksi</h2>
          <p className="mt-0.5 text-xs text-muted">
            Kelola kategori pemasukan dan pengeluaran.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-fg px-3 text-xs font-medium text-bg hover:opacity-90 sm:w-auto"
        >
          <Plus size={14} />
          Tambah Kategori
        </button>
      </div>

      {categories.length === 0 ? (
        <div className="flex flex-col items-center rounded-lg border border-dashed border-line px-4 py-8 text-center">
          <Tag size={18} className="text-muted" />
          <p className="mt-2 text-xs text-muted">
            Belum ada kategori. Tambahkan kategori untuk mengelompokkan
            transaksi Anda.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {renderGroup("Pengeluaran", expenseCategories)}
          {renderGroup("Pemasukan", incomeCategories)}
        </div>
      )}

      <FormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Ubah Kategori" : "Tambah Kategori"}
        submitLabel={editing ? "Simpan Perubahan" : "Simpan Kategori"}
        fields={fields}
        onSubmit={handleSubmit}
        returnFocusRef={modalTriggerRef}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        returnFocusRef={deleteTriggerRef}
        title="Hapus Kategori"
        description={
          deleting
            ? `Apakah Anda yakin ingin menghapus kategori "${deleting.name}"?`
            : ""
        }
        blockedMessage={deleteError}
        onConfirm={() =>
          deleting ? deleteCategory(deleting.id) : undefined
        }
      />
    </section>
  );
}
