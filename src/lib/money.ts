const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/** Format integer rupiah into Indonesian Rupiah currency string without decimals. */
export function formatRupiah(n: number): string {
  if (!Number.isFinite(n)) return rupiahFormatter.format(0);
  return rupiahFormatter.format(Math.round(n));
}

/** Parse a formatted Rupiah string into an integer rupiah number. */
export function parseRupiah(str: string): number {
  const trimmed = str.trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith("-") || /-\s*rp/i.test(trimmed);
  const integerPart = trimmed.split(",")[0] ?? "";
  const digits = integerPart.replace(/\D/g, "");
  if (!digits) return 0;

  const value = Number.parseInt(digits, 10);
  return isNegative ? -value : value;
}
