export default function PageHeader({
  title,
  sub,
  action,
  onAction,
}: {
  title: string;
  sub: string;
  action?: string;
  onAction?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-sub">{sub}</p>
      </div>
      {action && (
        <button
          type="button"
          onClick={onAction}
          className="h-11 w-full shrink-0 rounded-lg bg-fg px-3.5 text-sm font-medium text-bg transition-opacity hover:opacity-90 sm:w-auto"
        >
          + {action}
        </button>
      )}
    </header>
  );
}
