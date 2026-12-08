import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  Check,
  LoaderCircle,
  MessageCircle,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import TransactionModal from "../components/transactions/TransactionModal";
import { useAuth } from "../auth/AuthContext";
import { auth } from "../lib/firebase";
import { buildChatContext, getWibDate } from "../lib/chatContext";
import { formatRupiah } from "../lib/money";
import { useTransactions, type NewTransactionInput } from "../store/TransactionContext";

type ChatRole = "user" | "assistant";
interface ChatMessage {
  id: number;
  role: ChatRole;
  content: string;
}

interface ChatDraft extends NewTransactionInput {
  type: "income" | "expense" | "transfer";
  amount: number;
  walletId: string;
  date: string;
  toWalletId?: string;
  categoryId?: string;
  note?: string;
}

interface ActiveDraft {
  id: number;
  draft: ChatDraft;
  status: "active" | "saving" | "saved";
  duplicate?: boolean;
}

const MAX_INPUT_CHARS = 1_000;
const CHAT_STORAGE_KEY = "myos:assistant-chat";
const SUGGESTIONS = [
  "Ringkas pengeluaran saya bulan ini",
  "Bandingkan pengeluaran tiga bulan terakhir",
  "Bantu buat draf pengeluaran",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isChatMessage(value: unknown): value is ChatMessage {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    (value.role === "user" || value.role === "assistant") &&
    typeof value.content === "string"
  );
}

function readChatMessages(storageKey: string | null): ChatMessage[] {
  if (!storageKey) return [];
  const saved = sessionStorage.getItem(storageKey);
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  return Array.isArray(parsed) ? parsed.filter(isChatMessage) : [];
}

function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateDraft(
  value: unknown,
  wallets: ReturnType<typeof useTransactions>["wallets"],
  categories: ReturnType<typeof useTransactions>["categories"],
): ChatDraft | null {
  if (!isRecord(value)) return null;
  const { type, amount, walletId, toWalletId, categoryId, date, note } = value;
  if (
    (type !== "income" && type !== "expense" && type !== "transfer") ||
    typeof amount !== "number" ||
    !Number.isInteger(amount) ||
    amount <= 0 ||
    typeof walletId !== "string" ||
    !wallets.some((wallet) => wallet.id === walletId) ||
    typeof date !== "string" ||
    !isValidCalendarDate(date) ||
    (note !== undefined && typeof note !== "string")
  ) {
    return null;
  }

  if (type === "transfer") {
    if (
      typeof toWalletId !== "string" ||
      !wallets.some((wallet) => wallet.id === toWalletId) ||
      toWalletId === walletId ||
      categoryId !== undefined
    ) {
      return null;
    }
    return {
      type,
      amount,
      walletId,
      toWalletId,
      date,
      ...(note === undefined ? {} : { note }),
    };
  }

  if (
    typeof categoryId !== "string" ||
    !categories.some((category) => category.id === categoryId && category.type === type) ||
    toWalletId !== undefined
  ) {
    return null;
  }
  return {
    type,
    amount,
    walletId,
    categoryId,
    date,
    ...(note === undefined ? {} : { note }),
  };
}

function getDraftKey(draft: ChatDraft): string {
  return JSON.stringify({
    type: draft.type,
    amount: draft.amount,
    walletId: draft.walletId,
    toWalletId: draft.toWalletId ?? null,
    categoryId: draft.categoryId ?? null,
    date: draft.date,
    note: draft.note ?? "",
  });
}

function isDateFarFromToday(date: string): boolean {
  const [year, month, day] = date.split("-").map(Number);
  const [todayYear, todayMonth, todayDay] = getWibDate().split("-").map(Number);
  const target = Date.UTC(year, month - 1, day);
  const today = Date.UTC(todayYear, todayMonth - 1, todayDay);
  const previousYear = Date.UTC(todayYear - 1, todayMonth - 1, todayDay);
  const nextYear = Date.UTC(todayYear + 1, todayMonth - 1, todayDay);
  return target < previousYear || target > nextYear;
}

function getTypeLabel(type: ChatDraft["type"]): string {
  if (type === "income") return "Pemasukan";
  if (type === "expense") return "Pengeluaran";
  return "Transfer";
}

function getApiError(status: number): string {
  if (status === 401) return "Sesi masuk tidak valid atau sudah berakhir. Silakan masuk kembali.";
  if (status === 403) return "Akun ini belum memiliki akses ke Asisten.";
  if (status === 429) return "Permintaan terlalu banyak. Tunggu sebentar lalu coba lagi.";
  if (status >= 500) return "Layanan Asisten sedang terganggu. Coba lagi nanti.";
  return "Permintaan belum dapat diproses. Periksa pesan Anda lalu coba lagi.";
}

export default function Assistant() {
  const { user } = useAuth();
  const { wallets, categories, transactions, addTransaction } = useTransactions();
  const storageKey = user ? `${CHAT_STORAGE_KEY}:${user.uid}` : null;
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readChatMessages(storageKey),
  );
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [activeDraft, setActiveDraft] = useState<ActiveDraft | null>(null);
  const [draftModalOpen, setDraftModalOpen] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const messageIdRef = useRef(
    messages.reduce((largestId, message) => Math.max(largestId, message.id), 0),
  );
  const requestIdRef = useRef(0);
  const draftIdRef = useRef(0);
  const savedDraftsRef = useRef(new Set<string>());
  const savingDraftsRef = useRef(new Set<string>());
  const modalDraftRef = useRef<{ id: number; key: string } | null>(null);

  useEffect(() => {
    if (!storageKey) return;
    if (messages.length === 0) {
      sessionStorage.removeItem(storageKey);
      return;
    }
    sessionStorage.setItem(storageKey, JSON.stringify(messages));
  }, [messages, storageKey]);

  const addMessage = (role: ChatRole, content: string) => {
    const message = { id: ++messageIdRef.current, role, content };
    setMessages((current) => [...current, message]);
    requestAnimationFrame(() => messageEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }));
  };

  const startNewConversation = () => {
    requestIdRef.current += 1;
    if (modalDraftRef.current) savingDraftsRef.current.delete(modalDraftRef.current.key);
    modalDraftRef.current = null;
    setMessages([]);
    setInput("");
    setLoading(false);
    setActiveDraft(null);
    setDraftModalOpen(false);
    inputRef.current?.focus();
  };

  const sendMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || loading || text.length > MAX_INPUT_CHARS) return;

    const userMessage: ChatMessage = {
      id: ++messageIdRef.current,
      role: "user",
      content: text,
    };
    const nextHistory = [...messages, userMessage].slice(-12);
    setMessages((current) => [...current, userMessage]);
    setInput("");
    inputRef.current?.focus();
    setLoading(true);
    const currentRequest = ++requestIdRef.current;

    const appendError = (error: string) => {
      if (requestIdRef.current === currentRequest) addMessage("assistant", error);
    };

    const currentUser = auth.currentUser;
    if (!currentUser) {
      appendError("Anda belum masuk. Silakan masuk kembali untuk menggunakan Asisten.");
      setLoading(false);
      return;
    }

    let token: string;
    try {
      token = await currentUser.getIdToken();
    } catch {
      appendError("Sesi masuk tidak dapat diperiksa. Muat ulang sesi atau masuk kembali.");
      if (requestIdRef.current === currentRequest) setLoading(false);
      return;
    }
    if (requestIdRef.current !== currentRequest) return;

    try {
      const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          messages: nextHistory.map(({ role, content }) => ({ role, content })),
          context: buildChatContext(wallets, categories, transactions),
        }),
      });
      if (requestIdRef.current !== currentRequest) return;
      if (!response.ok) {
        appendError(getApiError(response.status));
        return;
      }

      let payload: unknown;
      try {
        payload = await response.json() as unknown;
      } catch {
        appendError("Balasan Asisten tidak dapat dibaca. Silakan coba lagi.");
        return;
      }
      if (!isRecord(payload) || typeof payload.reply !== "string") {
        appendError("Balasan Asisten tidak dapat dibaca. Silakan coba lagi.");
        return;
      }
      addMessage("assistant", payload.reply);

      if (payload.draft !== null && payload.draft !== undefined) {
        const draft = validateDraft(payload.draft, wallets, categories);
        if (!draft) {
          setActiveDraft(null);
          addMessage("assistant", "Draf transaksi tidak dapat dipakai karena detailnya tidak sesuai dengan data yang tersedia. Perjelas nama dompet, kategori, nominal, atau tanggal lalu coba lagi.");
          return;
        }
        const key = getDraftKey(draft);
        const duplicate = savedDraftsRef.current.has(key) || savingDraftsRef.current.has(key);
        setActiveDraft({
          id: ++draftIdRef.current,
          draft,
          status: savedDraftsRef.current.has(key) ? "saved" : duplicate ? "saving" : "active",
          duplicate,
        });
        if (duplicate) {
          addMessage("assistant", savedDraftsRef.current.has(key)
            ? "Draf yang sama sudah pernah disimpan dalam percakapan ini."
            : "Draf yang sama sedang diproses, jadi tidak dapat disimpan lagi.");
        }
      }
    } catch {
      appendError("Tidak dapat terhubung ke Asisten. Periksa koneksi internet lalu coba lagi.");
    } finally {
      if (requestIdRef.current === currentRequest) setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const saveDraft = async (active: ActiveDraft) => {
    if (active.status !== "active" || draftModalOpen) return;
    const key = getDraftKey(active.draft);
    if (savedDraftsRef.current.has(key) || savingDraftsRef.current.has(key)) {
      setActiveDraft((current) => current?.id === active.id
        ? { ...current, status: savedDraftsRef.current.has(key) ? "saved" : "saving", duplicate: true }
        : current);
      return;
    }

    savingDraftsRef.current.add(key);
    setActiveDraft((current) => current?.id === active.id ? { ...current, status: "saving" } : current);
    try {
      const result = await addTransaction(active.draft);
      if (!result.ok) {
        addMessage("assistant", result.error ?? "Transaksi gagal disimpan. Silakan coba lagi.");
        setActiveDraft((current) => current && getDraftKey(current.draft) === key
          ? { ...current, status: "active", duplicate: false }
          : current);
        return;
      }
      savedDraftsRef.current.add(key);
      setActiveDraft((current) => current && getDraftKey(current.draft) === key
        ? { ...current, status: "saved", duplicate: false }
        : current);
      addMessage("assistant", "Transaksi berhasil disimpan.");
    } catch {
      addMessage("assistant", "Transaksi gagal disimpan. Silakan coba lagi.");
      setActiveDraft((current) => current && getDraftKey(current.draft) === key
        ? { ...current, status: "active", duplicate: false }
        : current);
    } finally {
      savingDraftsRef.current.delete(key);
    }
  };

  const openDraftEditor = (active: ActiveDraft) => {
    const key = getDraftKey(active.draft);
    savingDraftsRef.current.add(key);
    modalDraftRef.current = { id: active.id, key };
    setDraftModalOpen(true);
  };

  const closeDraftEditor = () => {
    const modalDraft = modalDraftRef.current;
    if (modalDraft && !savedDraftsRef.current.has(modalDraft.key)) {
      savingDraftsRef.current.delete(modalDraft.key);
      setActiveDraft((current) => current && getDraftKey(current.draft) === modalDraft.key
        ? { ...current, status: "active", duplicate: false }
        : current);
    }
    modalDraftRef.current = null;
    setDraftModalOpen(false);
  };

  const markModalDraftSaved = () => {
    const modalDraft = modalDraftRef.current;
    if (!modalDraft) return;
    savedDraftsRef.current.add(modalDraft.key);
    savingDraftsRef.current.delete(modalDraft.key);
    setActiveDraft((current) => current && getDraftKey(current.draft) === modalDraft.key
      ? { ...current, status: "saved", duplicate: false }
      : current);
    addMessage("assistant", "Transaksi berhasil disimpan.");
    modalDraftRef.current = null;
  };

  const walletName = (id: string) => wallets.find((wallet) => wallet.id === id)?.name ?? "Dompet tidak tersedia";
  const categoryName = (id: string | undefined) => categories.find((category) => category.id === id)?.name ?? "—";

  return (
    <section className="mx-auto flex h-[calc(100dvh-12rem)] min-h-[16rem] max-h-[54rem] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm lg:h-[min(74dvh,54rem)]">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
            <Sparkles size={19} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold">Asisten Keuangan</h1>
            <p className="truncate text-xs text-sub">Bantu memahami ringkasan dan menyiapkan draf transaksi</p>
          </div>
        </div>
        <button
          type="button"
          onClick={startNewConversation}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-xs font-medium text-sub hover:bg-elevated hover:text-fg sm:text-sm"
        >
          <RotateCcw size={15} aria-hidden="true" />
          <span className="hidden sm:inline">Percakapan baru</span>
          <span className="sm:hidden">Baru</span>
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5" role="log" aria-label="Percakapan dengan Asisten" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 ? (
          <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center py-5 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-elevated text-accent">
              <MessageCircle size={22} aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-semibold">Apa yang ingin Anda ketahui?</h2>
            <p className="mt-1 text-sm text-sub">Asisten menggunakan ringkasan data keuangan Anda untuk membantu menjawab.</p>
            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  type="button"
                  key={suggestion}
                  disabled={loading}
                  onClick={() => void sendMessage(suggestion)}
                  className="min-h-11 rounded-xl border border-line bg-bg px-3 py-2 text-left text-xs text-sub transition-colors hover:border-accent/50 hover:text-fg disabled:opacity-50 sm:text-center"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col gap-4">
            {messages.map((message) => (
              <div key={message.id} className={`flex items-start gap-2.5 ${message.role === "user" ? "flex-row-reverse" : ""}`}>
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${message.role === "user" ? "bg-accent/10 text-accent" : "bg-elevated text-sub"}`}>
                  {message.role === "user" ? <UserRound size={15} aria-hidden="true" /> : <Bot size={16} aria-hidden="true" />}
                </span>
                <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${message.role === "user" ? "rounded-tr-md bg-accent text-bg" : "rounded-tl-md bg-elevated text-fg"}`}>
                  {message.content}
                </p>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2.5 text-sm text-sub" role="status" aria-label="Asisten sedang mengetik">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-elevated"><Bot size={16} aria-hidden="true" /></span>
                <span className="inline-flex items-center gap-2 rounded-2xl bg-elevated px-3.5 py-2.5">
                  <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                  Asisten sedang mengetik…
                </span>
              </div>
            )}
            <div ref={messageEndRef} />
          </div>
        )}

        {activeDraft && (
          <article className="mx-auto mt-5 max-w-2xl rounded-xl border border-accent/40 bg-bg p-4" aria-label="Draf transaksi">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Draf {getTypeLabel(activeDraft.draft.type).toLowerCase()}</h2>
                <p className="mt-1 text-lg font-bold tabular-nums">{formatRupiah(activeDraft.draft.amount)}</p>
              </div>
              {activeDraft.status !== "saved" && !draftModalOpen && (
                <button type="button" onClick={() => setActiveDraft(null)} aria-label="Batal" className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-xs text-muted hover:bg-elevated hover:text-fg">
                  <X size={17} aria-hidden="true" />
                  Batal
                </button>
              )}
            </div>
            <dl className="mt-3 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-xs sm:text-sm">
              <dt className="text-muted">Jenis</dt><dd>{getTypeLabel(activeDraft.draft.type)}</dd>
              <dt className="text-muted">Dompet</dt><dd className="break-words">{activeDraft.draft.type === "transfer" ? `${walletName(activeDraft.draft.walletId)} → ${walletName(activeDraft.draft.toWalletId ?? "")}` : walletName(activeDraft.draft.walletId)}</dd>
              {activeDraft.draft.type !== "transfer" && <><dt className="text-muted">Kategori</dt><dd>{categoryName(activeDraft.draft.categoryId)}</dd></>}
              <dt className="text-muted">Tanggal</dt><dd>{activeDraft.draft.date}</dd>
              {activeDraft.draft.note && <><dt className="text-muted">Catatan</dt><dd className="break-words">{activeDraft.draft.note}</dd></>}
            </dl>
            {isDateFarFromToday(activeDraft.draft.date) && (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-700 dark:text-amber-400" role="status">Tanggal draf lebih dari satu tahun dari hari ini. Periksa kembali sebelum menyimpan.</p>
            )}
            {activeDraft.duplicate && activeDraft.status === "saving" && <p className="mt-3 text-xs text-sub">Draf yang sama sedang diproses.</p>}
            <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-line pt-3">
              {activeDraft.status === "saved" ? (
                <span className="inline-flex h-10 items-center gap-2 px-2 text-sm font-medium text-accent"><Check size={16} aria-hidden="true" />Tersimpan</span>
              ) : (
                <>
                  <button type="button" disabled={activeDraft.status !== "active" || draftModalOpen} onClick={() => openDraftEditor(activeDraft)} className="inline-flex h-10 items-center gap-2 rounded-lg border border-line px-3 text-sm hover:bg-elevated disabled:opacity-50"><Pencil size={14} aria-hidden="true" />Ubah</button>
                  <button type="button" disabled={activeDraft.status !== "active" || draftModalOpen} onClick={() => void saveDraft(activeDraft)} className="inline-flex h-10 items-center gap-2 rounded-lg bg-accent px-4 text-sm font-semibold text-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50">
                    {activeDraft.status === "saving" ? <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
                    {activeDraft.status === "saving" ? "Menyimpan…" : "Simpan"}
                  </button>
                </>
              )}
            </div>
          </article>
        )}
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 border-t border-line bg-surface px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
        <div className="mx-auto flex max-w-2xl items-end gap-2 rounded-xl border border-line bg-bg p-2 focus-within:border-accent/70">
          <label className="sr-only" htmlFor="assistant-message">Tulis pesan</label>
          <textarea
            id="assistant-message"
            ref={inputRef}
            rows={1}
            maxLength={MAX_INPUT_CHARS}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="Tanyakan tentang keuangan Anda…"
            className="max-h-32 min-h-11 min-w-0 flex-1 resize-y bg-transparent px-2 py-2.5 text-base text-fg outline-none placeholder:text-muted disabled:opacity-60"
          />
          <button type="submit" disabled={loading || !input.trim()} aria-label="Kirim pesan" className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-accent text-bg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">
            {loading ? <LoaderCircle size={18} className="animate-spin" aria-hidden="true" /> : <Send size={17} aria-hidden="true" />}
          </button>
        </div>
        <p className="mx-auto mt-1.5 max-w-2xl text-right text-[10px] text-muted">{input.length}/{MAX_INPUT_CHARS} · Enter untuk kirim, Shift+Enter untuk baris baru</p>
      </form>

      <TransactionModal
        open={draftModalOpen}
        onClose={closeDraftEditor}
        initialValues={activeDraft?.draft ?? null}
        onDraftSaved={markModalDraftSaved}
      />
    </section>
  );
}
