import { NavLink } from "react-router-dom";
import { LogOut, PanelLeftClose, PanelLeftOpen } from "lucide-react";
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
  icon: React.ElementType;
  collapsed: boolean;
  onClick?: () => void;
}) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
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
            className={cn("shrink-0", isActive && "text-accent")}
          />
          {!collapsed && <span>{label}</span>}
          {collapsed && (
            <span
              role="tooltip"
              className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-md border border-line bg-elevated px-2 py-1 text-xs opacity-0 shadow-lg transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {label}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

interface Props {
  collapsed: boolean;
  onToggle?: () => void;
  onNavigate?: () => void;
  mobile?: boolean;
}
export default function Sidebar({
  collapsed,
  onToggle,
  onNavigate,
  mobile,
}: Props) {
  const c = collapsed && !mobile;
  const { user, signOut } = useAuth();
  const userLabel = user?.displayName || user?.email || "Pengguna";
  const userInitial = userLabel.charAt(0).toUpperCase();

  return (
    <aside className="flex h-full flex-col overflow-y-auto border-r border-line bg-surface px-3 pt-[max(1rem,env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))]">
      <div
        className={cn(
          "mb-8 flex items-center px-1",
          c ? "justify-center" : "justify-between",
        )}
      >
        <Logo compact={c} />
      </div>
      <nav className="flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
        {!mobile && mainNav.map((n) => (
          <Item key={n.to} {...n} collapsed={c} onClick={onNavigate} />
        ))}
        {!mobile && <div className="my-4 border-t border-line" />}
        {secondaryNav.map((n) => (
          <Item key={n.to} {...n} collapsed={c} onClick={onNavigate} />
        ))}
      </nav>
      <div
        className={cn(
          "mt-3 flex items-center gap-3 border-t border-line pt-3",
          c && "justify-center",
        )}
      >
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-elevated text-xs font-medium">
          {userInitial}
        </div>
        {!c && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm">{userLabel}</div>
            <div className="truncate text-xs text-muted">Akun Google</div>
          </div>
        )}
        {!c && (
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label="Keluar"
            title="Keluar"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
          >
            <LogOut size={15} />
          </button>
        )}
        {!mobile && onToggle && !c && (
          <button
            onClick={onToggle}
            aria-label="Ciutkan sidebar"
            className="grid h-11 w-11 shrink-0 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
          >
            <PanelLeftClose size={16} />
          </button>
        )}
      </div>
      {!mobile && onToggle && c && (
        <button
          onClick={onToggle}
          aria-label="Luaskan sidebar"
          className="mx-auto mt-2 grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
        >
          <PanelLeftOpen size={16} />
        </button>
      )}
      {c && !mobile && (
        <button
          type="button"
          onClick={() => void signOut()}
          aria-label="Keluar"
          title="Keluar"
          className="mx-auto mt-2 grid h-11 w-11 place-items-center rounded-md text-muted hover:bg-elevated hover:text-fg"
        >
          <LogOut size={15} />
        </button>
      )}
    </aside>
  );
}
