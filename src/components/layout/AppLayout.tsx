import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../auth/AuthContext";
import { useTransactions } from "../../store/TransactionContext";

const SIDEBAR_STORAGE_KEY = "myos:sidebar";

function initialCollapsedState() {
  const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (saved !== null) return saved === "1";
  return !window.matchMedia("(min-width: 1024px)").matches;
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(initialCollapsedState);
  const [hasPreference, setHasPreference] = useState(
    () => localStorage.getItem(SIDEBAR_STORAGE_KEY) !== null,
  );
  const [narrowViewport, setNarrowViewport] = useState(
    () => window.innerWidth < 1024,
  );
  const { pathname } = useLocation();
  const { error: authError } = useAuth();
  const { loading, error } = useTransactions();
  const expandedOverlay = narrowViewport && !collapsed;

  useEffect(() => {
    if (hasPreference) {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    }
  }, [collapsed, hasPreference]);

  useEffect(() => {
    const updateViewport = () => {
      setNarrowViewport(window.innerWidth < 1024);
      if (!hasPreference) {
        setCollapsed(!window.matchMedia("(min-width: 1024px)").matches);
      }
    };
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, [hasPreference]);

  const toggleSidebar = () => {
    setHasPreference(true);
    setCollapsed((value) => !value);
  };

  return (
    <div className="flex h-dvh overflow-hidden">
      <div
        className={`relative z-20 shrink-0 ${collapsed ? "w-16 lg:w-16" : "w-16 lg:w-60"}`}
      >
        <Sidebar
          collapsed={collapsed}
          onToggle={toggleSidebar}
          onNavigate={() => {
            if (narrowViewport) setCollapsed(true);
          }}
        />
      </div>
      <AnimatePresence>
        {expandedOverlay && (
          <motion.button
            type="button"
            key="sidebar-overlay"
            aria-label="Tutup sidebar"
            className="fixed inset-0 z-10 bg-black/40 lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCollapsed(true)}
          />
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Topbar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 md:px-8 md:py-8">
          {(authError || error) && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400"
            >
              {error ?? authError}
            </div>
          )}
          {loading ? (
            <div role="status" aria-label="Memuat data" className="space-y-4">
              <div className="h-8 w-48 animate-pulse rounded-lg bg-elevated" />
              <div className="h-40 animate-pulse rounded-xl bg-elevated" />
              <div className="h-40 animate-pulse rounded-xl bg-elevated" />
            </div>
          ) : (
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              <Outlet />
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
