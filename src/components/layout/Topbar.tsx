import { useLocation } from "react-router-dom";
import { APP_NAME } from "../../config/app";
import { useAuth } from "../../auth/AuthContext";

const crumbsOf = (path: string) => {
  const segments = path.split("/").filter(Boolean);
  return segments.length
    ? segments.map((segment) => segment[0].toUpperCase() + segment.slice(1))
    : ["Dashboard"];
};

export default function Topbar() {
  const crumbs = crumbsOf(useLocation().pathname);
  const { user } = useAuth();
  const userLabel = user?.displayName || user?.email || "Pengguna";

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-bg/80 px-4 backdrop-blur md:px-6">
      <span className="min-w-0 truncate text-sm font-medium sm:hidden">
        {crumbs[crumbs.length - 1]}
      </span>
      <nav
        aria-label="Breadcrumb"
        className="hidden text-sm text-muted sm:block"
      >
        <span>{APP_NAME}</span>
        {crumbs.map((crumb, index) => (
          <span key={index}>
            {" "}
            <span className="text-line">/</span>{" "}
            <span className={index === crumbs.length - 1 ? "text-fg" : ""}>
              {crumb}
            </span>
          </span>
        ))}
      </nav>
      <div className="ml-auto flex shrink-0 items-center">
        <div
          className="grid h-8 w-8 place-items-center rounded-full bg-elevated text-xs font-medium"
          title={userLabel}
        >
          {userLabel.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
}
