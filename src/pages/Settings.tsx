import { useRef, useState } from "react";
import { CloudUpload, Trash2 } from "lucide-react";
import CategoryManager from "../components/settings/CategoryManager";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import PageHeader from "../components/ui/PageHeader";
import Section from "../components/ui/Section";
import { useChat } from "../chat/ChatContext";
import { cn } from "../lib/cn";
import {
  STORAGE_KEY,
  useTransactions,
  type ImportCounts,
} from "../store/TransactionContext";

type Theme = "dark" | "light";

function hasLocalData(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export default function Settings() {
  const { importLocalData, clearAll } = useTransactions();
  const { clearChats } = useChat();

  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("light") ? "light" : "dark",
  );
  const [confirmClear, setConfirmClear] = useState(false);
  const [confirmClearChats, setConfirmClearChats] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localDataAvailable, setLocalDataAvailable] = useState(hasLocalData);
  const [importing, setImporting] = useState(false);
  const [importCounts, setImportCounts] = useState<ImportCounts | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const clearTriggerRef = useRef<HTMLElement | null>(null);
  const clearChatsTriggerRef = useRef<HTMLElement | null>(null);

  const applyTheme = (next: Theme) => {
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next !== "light");
  };

  const handleImport = async () => {
    setImporting(true);
    setImportError(null);
    setNotice(null);
    const result = await importLocalData();
    setImporting(false);
    if (!result.ok) {
      setImportError(result.error ?? "Impor data lokal gagal.");
      return;
    }
    setImportCounts(result.imported ?? null);
    setNotice("Data lokal berhasil diimpor ke cloud.");
  };

  const handleRemoveLocalData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      setLocalDataAvailable(false);
      setNotice("Data lokal berhasil dihapus.");
      setImportError(null);
    } catch (error) {
      setImportError(
        error instanceof Error
          ? error.message
          : "Data lokal gagal dihapus.",
      );
    }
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
      {importError && (
        <div
          role="alert"
          className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
        >
          {importError}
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
                  "h-11 rounded-md px-4 text-xs",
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
          Data akun tersimpan di Firestore dan disinkronkan secara real-time.
          Data lokal lama tidak dihapus otomatis.
        </p>
        <div className="divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm">Impor data lokal ke cloud</div>
              <div className="text-xs text-muted">
                Salin data dari localStorage ke akun Firestore Anda.
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleImport()}
              disabled={!localDataAvailable || importing}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-line px-3 text-xs font-medium hover:bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CloudUpload size={13} />
              {importing ? "Mengimpor..." : "Impor data lokal ke cloud"}
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm">Hapus semua riwayat chat</div>
              <div className="text-xs text-muted">Hanya menghapus percakapan dan pesan Asisten. Data keuangan tidak berubah.</div>
            </div>
            <button type="button" onClick={(event) => { clearChatsTriggerRef.current = event.currentTarget; setConfirmClearChats(true); }} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-500 hover:bg-red-500/20">
              <Trash2 size={13} /> Hapus riwayat chat
            </button>
          </div>
          {importCounts && (
            <div className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="text-xs text-sub">
                Diimpor: {importCounts.wallets} dompet,{" "}
                {importCounts.categories} kategori, dan{" "}
                {importCounts.transactions} transaksi.
              </div>
              {localDataAvailable && (
                <button
                  type="button"
                  onClick={handleRemoveLocalData}
                  className="h-11 rounded-lg border border-line px-3 text-xs font-medium hover:bg-elevated"
                >
                  Hapus data lokal
                </button>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0 flex-1">
              <div className="text-sm">Hapus Semua Data</div>
              <div className="text-xs text-muted">
                Hapus seluruh dompet, kategori, dan transaksi di akun cloud.
              </div>
            </div>
            <button
              type="button"
              onClick={(event) => {
                clearTriggerRef.current = event.currentTarget;
                setConfirmClear(true);
              }}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 text-xs font-medium text-red-500 hover:bg-red-500/20"
            >
              <Trash2 size={13} />
              Hapus Semua Data
            </button>
          </div>
        </div>
      </Section>

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        returnFocusRef={clearTriggerRef}
        title="Hapus Semua Data"
        description="Seluruh dompet, kategori, dan transaksi di akun cloud akan dihapus permanen."
        confirmLabel="Ya, Hapus Semua"
        confirmationKeyword="HAPUS"
        onConfirm={async () => {
          const result = await clearAll();
          if (result.ok) setNotice("Seluruh data cloud berhasil dihapus.");
          return result;
        }}
      />
      <ConfirmDialog
        open={confirmClearChats}
        onClose={() => setConfirmClearChats(false)}
        returnFocusRef={clearChatsTriggerRef}
        title="Hapus semua riwayat chat"
        description="Seluruh percakapan dan pesan Asisten di akun ini akan dihapus permanen. Dompet, kategori, dan transaksi tidak akan diubah."
        confirmLabel="Ya, hapus riwayat chat"
        confirmationKeyword="HAPUS"
        onConfirm={async () => {
          const result = await clearChats();
          if (result.ok) setNotice("Seluruh riwayat chat berhasil dihapus.");
          return result;
        }}
      />
    </div>
  );
}
