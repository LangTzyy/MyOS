import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { addDoc, collection, deleteDoc, doc, endBefore, getDocs, limit, limitToLast, onSnapshot, orderBy, query, runTransaction, serverTimestamp, updateDoc, writeBatch, type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore";
import { useAuth } from "../auth/AuthContext";
import { auth, db } from "../lib/firebase";
import { buildChatContext } from "../lib/chatContext";
import { useTransactions, type NewTransactionInput } from "../store/TransactionContext";

export interface ChatMessage { id: string; role: "user" | "assistant"; content: string; createdAt: number; draft?: NewTransactionInput; draftStatus?: "pending" | "saving" | "saved" | "cancelled"; savedTransactionId?: string }
export interface ChatSummary { id: string; title: string; createdAt: number; updatedAt: number }
interface ChatValue { chats: ChatSummary[]; chatId: string | null; messages: ChatMessage[]; loading: boolean; sending: boolean; error: string | null; hasMore: boolean; sendMessage: (text: string) => Promise<void>; selectChat: (id: string | null) => void; newChat: () => void; loadOlder: () => Promise<void>; deleteChat: (id: string) => Promise<{ok:boolean;error?:string}>; clearChats: () => Promise<{ok:boolean;error?:string}>; saveDraft: (message: ChatMessage) => Promise<{ok:boolean;error?:string}>; updateDraftStatus: (message: ChatMessage, status: "cancelled" | "saved") => Promise<void> }
const Context = createContext<ChatValue | null>(null);
const MAX_CONTENT = 4000;
const MAX_INPUT = 1000;
const errorText = (e: unknown) => e instanceof Error ? e.message : "Terjadi kesalahan saat mengakses riwayat chat.";
const timeOf = (value: unknown, fallback: number) => value && typeof value === "object" && "toMillis" in value && typeof value.toMillis === "function" ? value.toMillis() : fallback;
function stableTime(cache: Map<string, number>, id: string, value: unknown): number {
  const existing = cache.get(id);
  if (existing !== undefined) return existing;
  const timestamp = timeOf(value, Date.now());
  cache.set(id, timestamp);
  return timestamp;
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const { wallets, categories, transactions, addTransaction } = useTransactions();
  const [chats, setChats] = useState<ChatSummary[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [olderCursor, setOlderCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const clientTimes = useRef(new Map<string, number>());
  const requests = useRef(0);
  const pendingPage = useRef<ChatMessage[]>([]);
  const initializedUid = useRef<string | null>(null);

  useEffect(() => {
    setChats([]); setChatId(null); setMessages([]); setError(null); setHasMore(false); setOlderCursor(null); clientTimes.current.clear(); initializedUid.current = null;
    if (!uid) return () => {};
    const q = query(collection(db, "users", uid, "chats"), orderBy("updatedAt", "desc"), limit(30));
    const unsubscribe = onSnapshot(q, (snap) => {
      const rows = snap.docs.map((item) => { const d = item.data(); const fallback = stableTime(clientTimes.current, item.id, d.updatedAt ?? d.createdAt); return { id: item.id, title: typeof d.title === "string" ? d.title : "Percakapan", createdAt: stableTime(clientTimes.current, `${item.id}:created`, d.createdAt), updatedAt: fallback }; });
      setChats(rows);
      setChatId((current) => {
        if (current && rows.some((row) => row.id === current)) return current;
        if (initializedUid.current !== uid) { initializedUid.current = uid; return rows[0]?.id ?? null; }
        return current;
      });
    }, (e) => setError(errorText(e)));
    return () => { unsubscribe(); };
  }, [uid]);

  useEffect(() => {
    setMessages([]); setHasMore(false); setOlderCursor(null); pendingPage.current = [];
    if (!uid || !chatId) return () => {};
    setLoading(true);
    const q = query(collection(db, "users", uid, "chats", chatId, "messages"), orderBy("createdAt", "asc"), limitToLast(100));
    const unsubscribe = onSnapshot(q, (snap) => {
      if (pendingPage.current.length === 0) {
        setHasMore(snap.size === 100);
        setOlderCursor(snap.docs[0] ?? null);
      }
      const rows = [...pendingPage.current, ...snap.docs.map((item) => { const d = item.data(); return { id: item.id, role: d.role === "user" ? "user" as const : "assistant" as const, content: typeof d.content === "string" ? d.content.slice(0, MAX_CONTENT) : "", createdAt: stableTime(clientTimes.current, item.id, d.createdAt), ...(d.draft && typeof d.draft === "object" ? { draft: d.draft as NewTransactionInput } : {}), ...(d.draftStatus === "pending" || d.draftStatus === "saving" || d.draftStatus === "saved" || d.draftStatus === "cancelled" ? { draftStatus: d.draftStatus } : {}), ...(typeof d.savedTransactionId === "string" ? { savedTransactionId: d.savedTransactionId } : {}) }; })];
      const unique = new Map(rows.map((row) => [row.id, row]));
      setMessages([...unique.values()].sort((a,b) => a.createdAt-b.createdAt || a.id.localeCompare(b.id)));
      setLoading(false);
    }, (e) => { setError(errorText(e)); setLoading(false); });
    return () => { unsubscribe(); };
  }, [uid, chatId]);

  const sendMessage = useCallback(async (raw: string) => {
    const content = raw.trim().slice(0, MAX_CONTENT);
    if (!uid || !content || sending) return;
    const request = ++requests.current; setSending(true); setError(null);
    try {
      let activeId = chatId;
      if (!activeId) {
        const now = Date.now();
        const created = await addDoc(collection(db, "users", uid, "chats"), { title: content.slice(0, 60), createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        activeId = created.id; clientTimes.current.set(activeId, now); setChatId(activeId);
      }
      const chatRef = doc(db, "users", uid, "chats", activeId);
      const messagesRef = collection(chatRef, "messages");
      const now = Date.now();
      const userDoc = await addDoc(messagesRef, { role: "user", content, createdAt: serverTimestamp() });
      clientTimes.current.set(userDoc.id, now);
      await updateDoc(chatRef, { updatedAt: serverTimestamp() });
      const history = [...messages, { id: userDoc.id, role: "user" as const, content, createdAt: now }].slice(-12).map(({role,content:body}) => ({role,content:body}));
      const currentUser = auth.currentUser;
      if (!currentUser || currentUser.uid !== uid) throw new Error("Sesi masuk tidak tersedia. Pesan Anda sudah tersimpan.");
      const token = await currentUser.getIdToken();
      const baseUrl = import.meta.env.VITE_API_BASE_URL ?? "";
      const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, { method:"POST", headers:{"Content-Type":"application/json",Authorization:`Bearer ${token}`}, body:JSON.stringify({messages:history,context:buildChatContext(wallets,categories,transactions)}) });
      if (!response.ok) throw new Error(response.status === 401 ? "Sesi masuk tidak valid. Silakan masuk kembali." : response.status === 403 ? "Akun ini belum memiliki akses ke Asisten." : response.status === 429 ? "Permintaan terlalu banyak. Tunggu sebentar lalu coba lagi." : "Layanan Asisten belum dapat memproses permintaan.");
      const payload: unknown = await response.json();
      if (!payload || typeof payload !== "object" || !("reply" in payload) || typeof payload.reply !== "string") throw new Error("Balasan Asisten tidak dapat dibaca.");
      const reply = payload.reply.slice(0, MAX_CONTENT);
      const draft = "draft" in payload && payload.draft && typeof payload.draft === "object" ? payload.draft : undefined;
      const at = Date.now();
      const replyRef = await addDoc(messagesRef, { role:"assistant",content:reply,createdAt:serverTimestamp(),...(draft ? {draft,draftStatus:"pending"} : {}) });
      clientTimes.current.set(replyRef.id, at);
      await updateDoc(chatRef,{updatedAt:serverTimestamp()});
      if (draft) {
        const old = messages.filter((m) => m.draftStatus === "pending");
        await Promise.all(old.map((m) => updateDoc(doc(messagesRef,m.id),{draftStatus:"cancelled"})));
      }
    } catch (e) { if (request === requests.current) setError(errorText(e)); }
    finally { if (request === requests.current) setSending(false); }
  }, [uid,chatId,sending,messages,wallets,categories,transactions]);

  const loadOlder = useCallback(async () => {
    if (!uid || !chatId || !olderCursor || !hasMore) return;
    const snap = await getDocs(query(collection(db,"users",uid,"chats",chatId,"messages"),orderBy("createdAt","asc"),endBefore(olderCursor),limitToLast(100)));
    const rows = snap.docs.map((item) => { const d=item.data(); return {id:item.id,role:d.role==="user"?"user" as const:"assistant" as const,content:typeof d.content==="string"?d.content.slice(0,MAX_CONTENT):"",createdAt:stableTime(clientTimes.current,item.id,d.createdAt),...(d.draft&&typeof d.draft==="object"?{draft:d.draft as NewTransactionInput}:{}),...(typeof d.draftStatus==="string"?{draftStatus:d.draftStatus as ChatMessage["draftStatus"]}:{})}; });
    pendingPage.current = [...pendingPage.current,...rows].slice(-500); setHasMore(snap.size===100);
    if (snap.docs.length) setOlderCursor(snap.docs[0]);
    setMessages((current) => [...rows,...current].filter((row,index,all)=>all.findIndex((other)=>other.id===row.id)===index).sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id)));
  },[uid,chatId,olderCursor,hasMore]);

  const deleteChat = useCallback(async (id:string) => { if(!uid)return {ok:false,error:"Sesi pengguna tidak tersedia."}; try { const ref=collection(db,"users",uid,"chats",id,"messages"); for(;;){const snap=await getDocs(query(ref,limit(500)));if(snap.empty)break;const batch=writeBatch(db);snap.docs.forEach((item)=>batch.delete(item.ref));await batch.commit();} await deleteDoc(doc(db,"users",uid,"chats",id)); if(chatId===id)setChatId(null); return {ok:true}; }catch(e){return {ok:false,error:errorText(e)};} },[uid,chatId]);
  const clearChats=useCallback(async()=>{if(!uid)return{ok:false,error:"Sesi pengguna tidak tersedia."};try{for(;;){const snap=await getDocs(query(collection(db,"users",uid,"chats"),limit(100)));if(snap.empty)break;for(const item of snap.docs){const messagesRef=collection(item.ref,"messages");for(;;){const children=await getDocs(query(messagesRef,limit(500)));if(children.empty)break;const batch=writeBatch(db);children.docs.forEach((child)=>batch.delete(child.ref));await batch.commit();}await deleteDoc(item.ref);}}setChatId(null);return{ok:true};}catch(e){return{ok:false,error:errorText(e)};}},[uid]);
  const updateDraftStatus=useCallback(async(message:ChatMessage,status:"cancelled"|"saved")=>{if(uid&&chatId)await updateDoc(doc(db,"users",uid,"chats",chatId,"messages",message.id),{draftStatus:status,...(status==="saved"?{savedTransactionId:"manual-confirmed"}:{})});},[uid,chatId]);
  const saveDraft=useCallback(async(message:ChatMessage)=>{if(!uid||!chatId||message.draftStatus!=="pending"||!message.draft)return{ok:false,error:"Draf ini tidak lagi dapat disimpan."};const ref=doc(db,"users",uid,"chats",chatId,"messages",message.id);let lockAcquired=false;let transactionCreated=false;try{await runTransaction(db,async(transaction)=>{const snapshot=await transaction.get(ref);if(!snapshot.exists()||snapshot.data().draftStatus!=="pending")throw new Error("Draf sudah diproses di tab lain atau tidak lagi pending.");transaction.update(ref,{draftStatus:"saving"});});lockAcquired=true;await updateDoc(ref,{draftStatus:"saving"});const result=await addTransaction(message.draft);if(!result.ok){await updateDoc(ref,{draftStatus:"pending"});return result;}transactionCreated=true;await updateDoc(ref,{draftStatus:"saved",savedTransactionId:result.transactionId??""});return{ok:true};}catch(e){if(lockAcquired&&!transactionCreated){try{await updateDoc(ref,{draftStatus:"pending"});}catch{}}return{ok:false,error:transactionCreated?"Transaksi mungkin sudah tersimpan. Periksa halaman Transaksi sebelum menyelesaikan status draf.":errorText(e)};}},[uid,chatId,addTransaction]);
  const value=useMemo<ChatValue>(()=>({chats,chatId,messages,loading,sending,error,hasMore,sendMessage,selectChat:(id)=>{setError(null);setChatId(id);},newChat:()=>{setError(null);setChatId(null);},loadOlder,deleteChat,clearChats,saveDraft,updateDraftStatus}),[chats,chatId,messages,loading,sending,error,hasMore,sendMessage,loadOlder,deleteChat,clearChats,saveDraft,updateDraftStatus]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useChat(){const value=useContext(Context);if(!value)throw new Error("useChat harus digunakan di dalam ChatProvider");return value;}
