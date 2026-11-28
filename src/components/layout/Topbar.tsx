import { useLocation } from "react-router-dom";
import { Bell, Menu, Search } from "lucide-react";
import { APP_NAME } from "../../config/app";
import { useAuth } from "../../auth/AuthContext";

const crumbsOf = (p: string) => {
  const s = p.split("/").filter(Boolean);
  return s.length
    ? s.map((x) => x[0].toUpperCase() + x.slice(1))
    : ["Dashboard"];
};

export default function Topbar({ onMenu }: { onMenu: () => void }) {
  const crumbs = crumbsOf(useLocation().pathname);
  const { user } = useAuth();
  const userLabel = user?.displayName || user?.email || "Pengguna";
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur md:px-6">
      <button
        onClick={onMenu}
        aria-label="Buka menu"
        className="rounded-md p-2 text-sub hover:bg-elevated md:hidden"
      >
        <Menu size={18} />
      </button>
      <span className="truncate text-sm font-medium sm:hidden">
        {crumbs[crumbs.length - 1]}
      </span>
      <nav
        aria-label="Breadcrumb"
        className="hidden text-sm text-muted sm:block"
      >
        <span>{APP_NAME}</span>
        {crumbs.map((c, i) => (
          <span key={i}>
            {" "}
            <span className="text-line">/</span>{" "}
            <span className={i === crumbs.length - 1 ? "text-fg" : ""}>
              {c}
            </span>
          </span>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <button
          aria-label="Cari"
          className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm text-muted transition-colors hover:border-muted/50 sm:w-60"
        >
          <Search size={15} />
          <span className="hidden flex-1 text-left sm:block">Cari…</span>
          <kbd className="hidden rounded border border-line px-1.5 text-[10px] sm:block">
            ⌘K
          </kbd>
        </button>
        <button
          aria-label="Notifikasi"
          className="relative rounded-lg p-2 text-sub hover:bg-elevated hover:text-fg"
        >
          <Bell size={17} />
          <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-accent" />
        </button>
        <div className="grid h-8 w-8 place-items-center rounded-full bg-elevated text-xs font-medium">
          {userLabel.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
