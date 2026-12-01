import { useEffect, useMemo, useState } from "react";
import { BarChart3 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/ui/PageHeader";
import Section from "../components/ui/Section";
import {
  formatMonthLabel,
  formatPeriodYYYYMM,
  getAvailablePeriods,
  getTotals,
} from "../lib/finance";
import { formatRupiah } from "../lib/money";
import { useTransactions } from "../store/TransactionContext";

export default function Reports() {
  const { categories, transactions } = useTransactions();
  const [isMobile, setIsMobile] = useState(false);

  const [selectedPeriod, setSelectedPeriod] = useState<string>(() =>
    formatPeriodYYYYMM(new Date()),
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 1023px)");
    const updateViewport = () => setIsMobile(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  const periods = useMemo(
    () => getAvailablePeriods(transactions),
    [transactions],
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const overall = useMemo(() => getTotals(transactions), [transactions]);
  const monthly = useMemo(
    () => getTotals(transactions, selectedPeriod),
    [transactions, selectedPeriod],
  );

  const monthlyCashflow = useMemo(() => {
    const asc = [...periods].sort((a, b) => a.localeCompare(b));
    return asc.map((p) => {
      const totals = getTotals(transactions, p);
      return {
        period: formatMonthLabel(p),
        pemasukan: totals.income,
        pengeluaran: totals.expense,
      };
    });
  }, [periods, transactions]);

  const categoryBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== "expense" || !tx.date.startsWith(selectedPeriod)) continue;
      const key = tx.categoryId ?? "lainnya";
      totals.set(key, (totals.get(key) ?? 0) + tx.amount);
    }

    const totalExpense = Array.from(totals.values()).reduce(
      (sum, v) => sum + v,
      0,
    );

    return Array.from(totals.entries())
      .map(([catId, amount]) => {
        const cat = categoryMap.get(catId);
        return {
          id: catId,
          name: cat?.name ?? "Lainnya",
          color: cat?.color ?? "#71717A",
          amount,
          percent:
            totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, selectedPeriod, categoryMap]);

  return (
    <div className="min-w-0 space-y-6">
      <PageHeader
        title="Laporan"
        sub="Grafik pemasukan vs pengeluaran per bulan dan pengeluaran per kategori (transfer tidak dihitung)."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4">
        <div className="text-sm">
          <span className="text-muted">Filter bulan: </span>
          <span className="font-medium">{formatMonthLabel(selectedPeriod)}</span>
        </div>
        <select
          aria-label="Pilih bulan laporan"
          value={selectedPeriod}
          onChange={(e) => setSelectedPeriod(e.target.value)}
          className="h-11 min-w-0 max-w-full rounded-lg border border-line bg-bg px-3 text-base outline-none focus:border-accent"
        >
          {periods.map((p) => (
            <option key={p} value={p}>
              {formatMonthLabel(p)}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">
            Pemasukan ({formatMonthLabel(selectedPeriod)})
          </div>
          <div className="mt-1.5 max-w-full truncate whitespace-nowrap text-[clamp(0.9rem,3vw,1.125rem)] font-semibold tabular-nums text-accent">
            {formatRupiah(monthly.income)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">
            Pengeluaran ({formatMonthLabel(selectedPeriod)})
          </div>
          <div className="mt-1.5 max-w-full truncate whitespace-nowrap text-[clamp(0.9rem,3vw,1.125rem)] font-semibold tabular-nums text-red-500">
            {formatRupiah(monthly.expense)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">
            Selisih ({formatMonthLabel(selectedPeriod)})
          </div>
          <div
            className={`mt-1.5 max-w-full truncate whitespace-nowrap text-[clamp(0.9rem,3vw,1.125rem)] font-semibold tabular-nums ${
              monthly.net < 0 ? "text-red-500" : "text-accent"
            }`}
          >
            {formatRupiah(monthly.net)}
          </div>
        </div>
        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="text-xs text-muted">Selisih Keseluruhan</div>
          <div
            className={`mt-1.5 max-w-full truncate whitespace-nowrap text-[clamp(0.9rem,3vw,1.125rem)] font-semibold tabular-nums ${
              overall.net < 0 ? "text-red-500" : ""
            }`}
          >
            {formatRupiah(overall.net)}
          </div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-surface px-6 py-14 text-center">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-elevated text-accent">
            <BarChart3 size={20} />
          </div>
          <h2 className="mt-3 text-sm font-medium">
            Belum ada data untuk dilaporkan
          </h2>
          <p className="mt-1 max-w-sm text-xs text-muted">
            Tambahkan transaksi pemasukan dan pengeluaran terlebih dahulu untuk
            melihat grafik laporan.
          </p>
        </div>
      ) : (
        <>
          <div className="grid min-w-0 gap-6 lg:grid-cols-2">
            <Section
              title="Pemasukan vs Pengeluaran per Bulan"
              className="min-w-0"
            >
              <div className="h-60 sm:h-72 lg:h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={monthlyCashflow}
                    margin={{ left: 0, right: 0, top: 8, bottom: 12 }}
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke="rgb(var(--line))"
                    />
                    <XAxis
                      dataKey="period"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
                      tickFormatter={(value: string) =>
                        isMobile ? value.slice(0, 3) : value
                      }
                    />
                    <YAxis
                      tickLine={false}
                      axisLine={false}
                      width={isMobile ? 42 : 52}
                      tick={{ fill: "rgb(var(--muted))", fontSize: 10 }}
                      tickFormatter={(val: number) =>
                        val >= 1_000_000
                          ? `${(val / 1_000_000).toFixed(1)}jt`
                          : val >= 1_000
                            ? `${Math.round(val / 1_000)}rb`
                            : String(val)
                      }
                    />
                    <Tooltip
                      cursor={{ fill: "rgb(var(--elevated))" }}
                      contentStyle={{
                        background: "rgb(var(--surface))",
                        border: "1px solid rgb(var(--line))",
                        borderRadius: 8,
                        fontSize: 12,
                        color: "rgb(var(--fg))",
                      }}
                      formatter={(value: number | string) =>
                        formatRupiah(Number(value))
                      }
                    />
                    <Legend
                      verticalAlign="bottom"
                      height={28}
                      wrapperStyle={{ fontSize: 11 }}
                    />
                    <Bar
                      dataKey="pemasukan"
                      name="Pemasukan"
                      fill="rgb(var(--accent))"
                      radius={[4, 4, 0, 0]}
                    />
                    <Bar
                      dataKey="pengeluaran"
                      name="Pengeluaran"
                      fill="#EF4444"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Section>

            <Section
              title={`Pengeluaran per Kategori (${formatMonthLabel(selectedPeriod)})`}
              className="min-w-0"
            >
              {categoryBreakdown.length === 0 ? (
                <div className="flex h-60 items-center justify-center text-xs text-muted sm:h-72 lg:h-80">
                  Belum ada pengeluaran pada bulan ini.
                </div>
              ) : (
                <div className="h-60 sm:h-72 lg:h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="amount"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={isMobile ? 42 : 52}
                        outerRadius={isMobile ? 72 : 86}
                        paddingAngle={2}
                      >
                        {categoryBreakdown.map((entry) => (
                          <Cell key={entry.id} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: "rgb(var(--surface))",
                          border: "1px solid rgb(var(--line))",
                          borderRadius: 8,
                          fontSize: 12,
                          color: "rgb(var(--fg))",
                        }}
                        formatter={(value: number | string) =>
                          formatRupiah(Number(value))
                        }
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Section>
          </div>

          <Section
            title={`Rincian Pengeluaran per Kategori (${formatMonthLabel(selectedPeriod)})`}
          >
            {categoryBreakdown.length === 0 ? (
              <div className="py-6 text-center text-xs text-muted">
                Tidak ada pengeluaran pada bulan ini.
              </div>
            ) : (
              <>
                <ul className="space-y-2 lg:hidden">
                  {categoryBreakdown.map((row) => (
                  <li
                    key={row.id}
                    className="flex min-w-0 items-center justify-between gap-3 rounded-lg bg-elevated/50 px-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: row.color }}
                      />
                      <span className="truncate text-sm">{row.name}</span>
                    </div>
                    <div className="max-w-[58%] min-w-0 shrink-0 text-right">
                      <div className="truncate whitespace-nowrap text-sm font-medium tabular-nums text-red-500">
                        {formatRupiah(row.amount)}
                      </div>
                      <div className="text-xs text-sub tabular-nums">
                        {row.percent}%
                      </div>
                    </div>
                  </li>
                  ))}
                </ul>
                <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-line text-xs text-muted">
                    <tr>
                      <th className="py-2.5 pr-4 font-medium">Kategori</th>
                      <th className="px-4 py-2.5 text-right font-medium">
                        Total Pengeluaran
                      </th>
                      <th className="py-2.5 pl-4 text-right font-medium">
                        Porsi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {categoryBreakdown.map((row) => (
                      <tr key={row.id}>
                        <td className="py-3 pr-4">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: row.color }}
                            />
                            <span>{row.name}</span>
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-medium tabular-nums text-red-500">
                          {formatRupiah(row.amount)}
                        </td>
                        <td className="py-3 pl-4 text-right text-sub tabular-nums">
                          {row.percent}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </Section>
        </>
      )}
    </div>
  );
}
