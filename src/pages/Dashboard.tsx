import PageHeader from "../components/ui/PageHeader";

export default function Dashboard() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        sub="Ringkasan kondisi keuangan pribadi Anda."
      />
      <div className="rounded-xl border border-line bg-surface p-6 text-sm text-muted">
        Halaman Dashboard sedang disiapkan.
      </div>
    </div>
  );
}
