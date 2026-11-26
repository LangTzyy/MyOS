import { APP_NAME, APP_TAGLINE } from "../../config/app";

export default function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
        <rect width="28" height="28" rx="8" className="fill-fg" />
        <path
          d="M10 8.5h4.2a5.5 5.5 0 0 1 0 11H10V8.5Z"
          className="stroke-bg"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>
      {!compact && (
        <div className="leading-tight">
          <div className="text-sm font-semibold tracking-tight">{APP_NAME}</div>
          <div className="text-[11px] text-muted">{APP_TAGLINE}</div>
        </div>
      )}
    </div>
  );
}
