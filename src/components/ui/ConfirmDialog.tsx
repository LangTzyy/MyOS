import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, X } from "lucide-react";

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  blockedMessage?: string | null;
  confirmationKeyword?: string;
  onConfirm?: () =>
    | void
    | { ok: boolean; error?: string }
    | Promise<void | { ok: boolean; error?: string }>;
}

export default function ConfirmDialog({
  open,
  onClose,
  title,
  description,
  confirmLabel = "Hapus",
  cancelLabel = "Batal",
  danger = true,
  blockedMessage,
  confirmationKeyword,
  onConfirm,
}: Props) {
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setConfirmation("");
      setActionError(null);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  const handleConfirm = async () => {
    if (submitting) return;
    setSubmitting(true);
    setActionError(null);
    try {
      const result = await onConfirm?.();
      if (result && !result.ok) {
        setActionError(result.error ?? "Tindakan gagal dilakukan.");
        return;
      }
      onClose();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Tindakan gagal dilakukan.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            className="absolute inset-0 bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="relative w-full max-w-md rounded-t-2xl border border-line bg-surface p-5 shadow-2xl sm:rounded-2xl"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.16 }}
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {danger && (
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-red-500/15 text-red-400">
                    <AlertTriangle size={16} />
                  </span>
                )}
                <h2 className="font-medium">{title}</h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="rounded-md p-1.5 text-muted hover:bg-elevated hover:text-fg"
              >
                <X size={16} />
              </button>
            </div>

            {blockedMessage || actionError ? (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
              >
                {actionError ?? blockedMessage}
              </div>
            ) : (
              <p className="text-sm text-sub">{description}</p>
            )}

            {confirmationKeyword && !blockedMessage && (
              <label className="mt-4 block text-sm">
                <span className="mb-1.5 block text-xs text-sub">
                  Ketik {confirmationKeyword} untuk melanjutkan
                </span>
                <input
                  autoComplete="off"
                  value={confirmation}
                  onChange={(event) => setConfirmation(event.target.value)}
                  className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-accent"
                />
              </label>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {blockedMessage && !actionError ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 w-full rounded-lg bg-fg px-4 text-sm font-medium text-bg hover:opacity-90 sm:h-9 sm:w-auto"
                >
                  Mengerti
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={submitting}
                    className="h-10 w-full rounded-lg border border-line px-3.5 text-sm hover:bg-elevated sm:h-9 sm:w-auto"
                  >
                    {cancelLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirm()}
                    disabled={
                      submitting ||
                      (confirmationKeyword !== undefined &&
                        confirmation !== confirmationKeyword)
                    }
                    className={
                      danger
                        ? "h-10 w-full rounded-lg bg-red-500 px-3.5 text-sm font-medium text-white hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto"
                        : "h-10 w-full rounded-lg bg-fg px-3.5 text-sm font-medium text-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto"
                    }
                  >
                    {submitting ? "Memproses..." : confirmLabel}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
