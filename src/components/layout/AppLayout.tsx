import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../../auth/AuthContext";
import { mainNav, secondaryNav } from "../../routes/nav";
import { useTransactions } from "../../store/TransactionContext";

const SIDEBAR_STORAGE_KEY = "myos:sidebar";
const mobileNav = [...mainNav, ...secondaryNav].slice(0, 5);

function initialCollapsedState() {
  const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY);
  if (saved !== null) return saved === "1";
  return !window.matchMedia("(min-width: 1024px)").matches;
}

function MobileBottomNavigation({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Navigasi utama"
      className="mobile-bottom-navigation fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 px-1 pt-1.5 backdrop-blur lg:hidden"
    >
      {mobileNav.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `relative flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[10px] font-medium leading-tight transition-colors ${
              isActive ? "text-accent" : "text-sub hover:text-fg"
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <motion.span
                  layoutId="mobile-active-tab"
                  className="absolute inset-1 rounded-lg bg-accent/10"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  aria-hidden="true"
                />
              )}
              <span className="relative z-10 flex flex-col items-center justify-center gap-1">
                <Icon size={19} aria-hidden="true" />
                <span className="max-w-full truncate">{label}</span>
              </span>
              {isActive && <span className="sr-only">(aktif)</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(initialCollapsedState);
  const [hasPreference, setHasPreference] = useState(
    () => localStorage.getItem(SIDEBAR_STORAGE_KEY) !== null,
  );
  const [wideViewport, setWideViewport] = useState(
    () => window.innerWidth >= 1024,
  );
  const { pathname } = useLocation();
  const { error: authError } = useAuth();
  const { loading, error } = useTransactions();

  useEffect(() => {
    if (hasPreference) {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? "1" : "0");
    }
  }, [collapsed, hasPreference]);

  useEffect(() => {
    const updateViewport = () => {
      const isWide = window.matchMedia("(min-width: 1024px)").matches;
      setWideViewport(isWide);
      if (!hasPreference) setCollapsed(!isWide);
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
        className={`hidden shrink-0 transition-[width] duration-200 lg:block ${collapsed ? "w-16" : "w-60"}`}
      >
        <Sidebar
          collapsed={collapsed}
          onToggle={toggleSidebar}
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <Topbar />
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
      {!wideViewport && <MobileBottomNavigation pathname={pathname} />}
    </div>
  );
}
