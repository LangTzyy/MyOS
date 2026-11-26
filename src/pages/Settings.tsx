import { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import CategoryManager from "../components/settings/CategoryManager";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import PageHeader from "../components/ui/PageHeader";
import Section from "../components/ui/Section";
import { cn } from "../lib/cn";
import { useTransactions } from "../store/TransactionContext";

type Theme = "dark" | "light";

export default function Settings() {
  const { resetToSeed, clearAll } = useTransactions();

  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("light") ? "light" : "dark",
  );
  const [confirmAction, setConfirmAction] = useState<"reset" | "clear" | null>(
    null,
  );
  const [notice, setNotice] = useState<string | null>(null);

  const applyTheme = (next: Theme) => {
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next !== "light");
  };

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        title="Pengaturan"
        sub="Sesuaikan preferensi tampilan, kategori, dan data aplikasi."
      />

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-accent"
        >
          {notice}
        </div>
      )}

      <Section title="Tampilan">
        <div className="flex items-center justify-between gap-4 text-sm">
          <span>Tema</span>
          <div className="flex rounded-lg border border-line p-0.5">
            {(
              [
                ["dark", "Gelap"],
                ["light", "Terang"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => applyTheme(value)}
                className={cn(
                  "rounded-md px-3 py-1 text-xs",
                  theme === value ? "bg-elevated text-fg" : "text-muted",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </Section>

      <CategoryManager />

      <Section title="Manajemen Data">
        <p className="mb-3 text-xs text-muted">
          Data dompet, kategori, dan transaksi tersimpan lokal di browser Anda
          (localStorage).
        </p>
        <div className="divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm">Reset ke Data Dummy</div>
              <div className="text-xs text-muted">
                Kembalikan dompet, kategori, dan transaksi ke data contoh awal.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction("reset")}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium hover:bg-elevated"
            >
              <RotateCcw size={13} />
              Reset ke Data Dummy
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div>
              <div className="text-sm">Hapus Semua Data</div>
              <div className="text-xs text-muted">
                Kosongkan seluruh dompet, kategori, dan transaksi agar dapat
                mulai dari nol.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction("clear")}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-500 hover:bg-red-500/20"
            >
              <Trash2 size={13} />
              Hapus Semua Data
            </button>
          </div>
        </div>
      </Section>

      <ConfirmDialog
        open={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction === "reset"
            ? "Reset ke Data Dummy"
            : "Hapus Semua Data"
        }
        description={
          confirmAction === "reset"
            ? "Seluruh dompet, kategori, dan transaksi saat ini akan diganti dengan data dummy awal. Lanjutkan?"
            : "Seluruh dompet, kategori, dan transaksi akan dihapus permanen dari penyimpanan lokal. Lanjutkan?"
        }
        confirmLabel={
          confirmAction === "reset" ? "Ya, Reset Data" : "Ya, Hapus Semua"
        }
        danger={confirmAction === "clear"}
        onConfirm={() => {
          if (confirmAction === "reset") {
            resetToSeed();
            setNotice("Data berhasil dikembalikan ke data dummy awal.");
          } else if (confirmAction === "clear") {
            clearAll();
            setNotice("Seluruh data berhasil dihapus.");
          }
        }}
      />
    </div>
  );
}
