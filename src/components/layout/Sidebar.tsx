import { type ElementType } from "react";
import { NavLink } from "react-router-dom";
import { LogOut, ChevronsLeft, ChevronsRight } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "../../lib/cn";
import { mainNav, secondaryNav } from "../../routes/nav";
import { useAuth } from "../../auth/AuthContext";
import Logo from "./Logo";

function Item({
  to,
  label,
  icon: Icon,
  collapsed,
  onClick,
}: {
  to: string;
  label: string;
  icon: ElementType;
  collapsed: boolean;
  onClick: () => void;
}) {
  return (
    <NavLink
      to={to}
      end
      onClick={onClick}
      title={collapsed ? label : undefined}
      aria-label={label}
      className={({ isActive }) =>
        cn(
          "group relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
          isActive
            ? "bg-accent/15 font-semibold text-accent"
            : "text-sub hover:bg-elevated/60 hover:text-fg",
          collapsed && "justify-center",
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute -left-3 h-6 w-1 rounded-full bg-accent" />
          )}
          <Icon
            size={18}
            strokeWidth={1.75}
            aria-hidden="true"
            className={cn("shrink-0", isActive && "text-accent")}
          />
          {!collapsed && <span>{label}</span>}
        </>
      )}
    </NavLink>
  );
}

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}

export default function Sidebar({ collapsed, onToggle, onNavigate }: Props) {
  const { user, signOut } = useAuth();
  const userLabel = user?.displayName || user?.email || "Pengguna";
  const userInitial = userLabel.charAt(0).toUpperCase();

  return (
    <motion.aside
      className="fixed inset-y-0 left-0 flex h-dvh flex-col overflow-hidden border-r border-line bg-surface px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] lg:sticky lg:top-0"
      animate={{ width: collapsed ? 64 : 240 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
    >
      <div
        className={cn(
          "mb-5 flex h-11 shrink-0 items-center",
          collapsed ? "justify-center" : "justify-between",
        )}
      >
        <Logo compact={collapsed} />
        {!collapsed && (
          <button
            type="button"
            onClick={onToggle}
            aria-label="Ciutkan sidebar"
            title="Ciutkan sidebar"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
          >
            <ChevronsLeft size={18} aria-hidden="true" />
          </button>
        )}
      </div>
      {collapsed && (
        <button
          type="button"
          onClick={onToggle}
          aria-label="Lebarkan sidebar"
          title="Lebarkan sidebar"
          className="mx-auto mb-3 grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
        >
          <ChevronsRight size={18} aria-hidden="true" />
        </button>
      )}
      <nav
        className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden"
        aria-label="Navigasi utama"
      >
        {mainNav.map((item) => (
          <Item
            key={item.to}
            {...item}
            collapsed={collapsed}
            onClick={onNavigate}
          />
        ))}
        <div className="my-3 mt-auto border-t border-line" />
        {secondaryNav.map((item) => (
          <Item
            key={item.to}
            {...item}
            collapsed={collapsed}
            onClick={onNavigate}
          />
        ))}
      </nav>
      <div
        className={cn(
          "mt-3 flex shrink-0 items-center gap-3 border-t border-line pt-3",
          collapsed && "flex-col gap-2",
        )}
      >
        <div
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-elevated text-xs font-medium"
          title={collapsed ? userLabel : undefined}
        >
          {userInitial}
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm">{userLabel}</div>
            <div className="truncate text-xs text-muted">Akun Google</div>
          </div>
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Keluar"
            title="Keluar"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
          >
            <LogOut size={15} aria-hidden="true" />
          </button>
        )}
        {collapsed && (
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Keluar"
            title="Keluar"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
          >
            <LogOut size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </motion.aside>
  );
}
