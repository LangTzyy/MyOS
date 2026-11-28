import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export interface Field {
  name: string;
  label: string;
  type?: "text" | "textarea" | "select" | "date" | "month";
  options?: [string, string][];
  required?: boolean;
  placeholder?: string;
  value?: string;
  inputMode?: "text" | "numeric" | "decimal";
  visible?: (values: Record<string, string>) => boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  fields: Field[] | ((values: Record<string, string>) => Field[]);
  submitLabel: string;
  returnFocusRef?: React.RefObject<HTMLElement | null>;
  onSubmit: (
    v: Record<string, string>,
  ) =>
    | void
    | { ok: boolean; error?: string }
    | Promise<void | { ok: boolean; error?: string }>;
  validate?: (v: Record<string, string>) => Record<string, string>;
  warning?: (v: Record<string, string>) => string | null;
  onFieldChange?: (
    name: string,
    value: string,
    current: Record<string, string>,
  ) => Record<string, string>;
}

const cls =
  "min-h-11 w-full rounded-lg border border-line bg-bg px-3 py-2 text-base outline-none placeholder:text-muted focus:border-accent sm:text-sm";

export default function FormModal({
  open,
  onClose,
  title,
  fields,
  submitLabel,
  returnFocusRef,
  onSubmit,
  validate,
  warning,
  onFieldChange,
}: Props) {
  const resolveInitial = () => {
    const baseFields = typeof fields === "function" ? fields({}) : fields;
    const initial: Record<string, string> = {};
    for (const f of baseFields) {
      initial[f.name] =
        f.value ?? (f.type === "select" ? (f.options?.[0]?.[0] ?? "") : "");
    }
    if (typeof fields === "function") {
      const refined = fields(initial);
      for (const f of refined) {
        if (!(f.name in initial)) {
          initial[f.name] =
            f.value ?? (f.type === "select" ? (f.options?.[0]?.[0] ?? "") : "");
        }
      }
    }
    return initial;
  };

  const [v, setV] = useState<Record<string, string>>(resolveInitial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
    } else if (wasOpen.current) {
      wasOpen.current = false;
      returnFocusRef?.current?.focus();
    }
  }, [open, returnFocusRef]);

  useEffect(() => {
    if (open) {
      setV(resolveInitial());
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);

  const activeFields = (typeof fields === "function" ? fields(v) : fields).filter(
    (f) => (f.visible ? f.visible(v) : true),
  );

  const set = (k: string, val: string) => {
    setV((prev) => {
      const next = onFieldChange
        ? onFieldChange(k, val, { ...prev, [k]: val })
        : { ...prev, [k]: val };
      return next;
    });
    setErrors((prev) => {
      if (!prev[k] && !prev._form) return prev;
      const copy = { ...prev };
      delete copy[k];
      delete copy._form;
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const nextErrors: Record<string, string> = {};

    for (const f of activeFields) {
      if (f.required && !(v[f.name] ?? "").trim()) {
        nextErrors[f.name] = `${f.label} wajib diisi.`;
      }
    }

    if (validate) {
      const customErrors = validate(v);
      for (const [k, msg] of Object.entries(customErrors)) {
        if (msg && !nextErrors[k]) {
          nextErrors[k] = msg;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const result = await onSubmit(v);
      if (result && !result.ok) {
        setErrors({ _form: result.error ?? "Data gagal disimpan." });
        return;
      }
      onClose();
    } catch (error) {
      setErrors({
        _form:
          error instanceof Error ? error.message : "Data gagal disimpan.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4"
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
          <motion.form
            noValidate
            onSubmit={handleSubmit}
            className="safe-sheet-bottom relative flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-t-2xl border border-line bg-surface p-5 shadow-2xl sm:rounded-2xl sm:pb-5"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.16 }}
          >
            <div className="mb-4 flex shrink-0 items-center justify-between">
              <h2 className="font-medium">{title}</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup"
                className="grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
              >
                <X size={16} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              {errors._form && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400"
                >
                  {errors._form}
                </div>
              )}
              {(() => {
                const warningMsg = warning?.(v);
                return warningMsg ? (
                  <div
                    role="status"
                    className="mb-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-500"
                  >
                    {warningMsg}
                  </div>
                ) : null;
              })()}
              <div className="space-y-4">
                {activeFields.map((f, i) => (
                  <label key={f.name} className="block text-sm">
                    <span className="mb-1.5 block text-xs text-sub">
                      {f.label}
                      {f.required && " *"}
                    </span>
                    {f.type === "textarea" ? (
                      <textarea
                        rows={3}
                        className={cls}
                        required={f.required}
                        placeholder={f.placeholder}
                        value={v[f.name] ?? ""}
                        onChange={(e) => set(f.name, e.target.value)}
                      />
                    ) : f.type === "select" ? (
                      <select
                        className={cls}
                        value={v[f.name] ?? ""}
                        onChange={(e) => set(f.name, e.target.value)}
                      >
                        {(f.options ?? []).map(([val, l]) => (
                          <option key={val} value={val}>
                            {l}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        autoFocus={i === 0}
                        type={f.type ?? "text"}
                        inputMode={f.inputMode}
                        className={cls}
                        required={f.required}
                        placeholder={f.placeholder}
                        value={v[f.name] ?? ""}
                        onChange={(e) => set(f.name, e.target.value)}
                      />
                    )}
                    {errors[f.name] && (
                      <span className="mt-1 block text-xs text-red-400">
                        {errors[f.name]}
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>
            <div className="mt-4 flex shrink-0 flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="h-11 w-full rounded-lg border border-line px-3.5 text-sm hover:bg-elevated sm:w-auto"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="h-11 w-full rounded-lg bg-fg px-3.5 text-sm font-medium text-bg hover:opacity-90 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
              >
                {submitting ? "Menyimpan..." : submitLabel}
              </button>
            </div>
          </motion.form>
        </div>
      )}
    </AnimatePresence>
  );
}
