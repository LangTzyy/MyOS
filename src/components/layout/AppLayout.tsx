import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal } from "lucide-react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../auth/AuthContext";
import { mainNav } from "../../routes/nav";
import { useTransactions } from "../../store/TransactionContext";

function BottomNavigation({
  onMore,
  moreActive,
  drawerOpen,
}: {
  onMore: () => void;
  moreActive: boolean;
  drawerOpen: boolean;
}) {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="mobile-bottom-navigation fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 px-1 pt-1.5 backdrop-blur md:hidden"
    >
      {mainNav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-medium leading-tight transition-colors ${
              isActive
                ? "bg-accent/10 text-accent"
                : "text-sub hover:text-fg"
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon size={19} aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
              {isActive && <span className="sr-only">(aktif)</span>}
            </>
          )}
        </NavLink>
      ))}
      <button
        type="button"
        onClick={onMore}
        aria-label="Lainnya"
        aria-current={moreActive ? "page" : undefined}
        aria-expanded={drawerOpen}
        className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-medium leading-tight transition-colors ${
          moreActive ? "bg-accent/10 text-accent" : "text-sub hover:text-fg"
        }`}
      >
        <MoreHorizontal size={19} aria-hidden="true" />
        <span>Lainnya</span>
      </button>
    </nav>
  );
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem("myfinance:sidebar") === "1",
  );
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  const { error: authError } = useAuth();
  const { loading, error } = useTransactions();
  useEffect(() => {
    localStorage.setItem("myfinance:sidebar", collapsed ? "1" : "0");
  }, [collapsed]);
  useEffect(() => {
    setDrawer(false);
  }, [pathname]);
  return (
    <div className="flex h-dvh overflow-hidden">
      <div
        className={`hidden shrink-0 transition-[width] duration-200 md:block ${collapsed ? "w-[68px]" : "w-60"} max-lg:!w-[68px]`}
      >
        <div className="hidden h-full lg:block">
          <Sidebar
            collapsed={collapsed}
            onToggle={() => setCollapsed((v) => !v)}
          />
        </div>
        <div className="h-full lg:hidden">
          <Sidebar collapsed />
        </div>
      </div>
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div
              key="bd"
              className="fixed inset-0 z-40 bg-black/60 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawer(false)}
            />
            <motion.div
              key="dr"
              className="fixed inset-y-0 left-0 z-50 w-64 md:hidden"
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.18 }}
            >
              <Sidebar
                collapsed={false}
                mobile
                onNavigate={() => setDrawer(false)}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Topbar onMenu={() => setDrawer(true)} />
        <main className="mobile-page-content mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 sm:px-6 md:px-8 md:py-8">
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
      <BottomNavigation
        onMore={() => setDrawer(true)}
        moreActive={drawer || pathname === "/pengaturan"}
        drawerOpen={drawer}
      />
    </div>
  );
}
