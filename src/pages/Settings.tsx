import { useState } from "react";
import PageHeader from "../components/ui/PageHeader";
import { cn } from "../lib/cn";

type Theme = "dark" | "light";

export default function Settings() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains("light") ? "light" : "dark",
  );

  const applyTheme = (next: Theme) => {
    setTheme(next);
    document.documentElement.classList.toggle("light", next === "light");
    document.documentElement.classList.toggle("dark", next !== "light");
  };

  return (
    <div className="max-w-2xl space-y-4">
      <PageHeader
        title="Pengaturan"
        sub="Sesuaikan preferensi tampilan dan aplikasi."
      />
      <section className="rounded-xl border border-line bg-surface px-5 pb-2 pt-4">
        <h2 className="text-sm font-medium">Tampilan</h2>
        <div className="divide-y divide-line">
          <div className="flex items-center justify-between gap-4 py-3 text-sm">
            <span>Tema</span>
            <div className="flex rounded-lg border border-line p-0.5">
              {(
                [
                  ["dark", "Gelap"],
                  ["light", "Terang"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => applyTheme(value)}
                  className={cn(
                    "rounded-md px-3 py-1 text-xs",
                    theme === value ? "bg-elevated text-fg" : "text-muted",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
