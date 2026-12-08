import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  MessageCircle,
  Settings,
  Wallet,
} from "lucide-react";

export const mainNav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/transaksi", label: "Transaksi", icon: ArrowLeftRight },
  { to: "/dompet", label: "Dompet", icon: Wallet },
  { to: "/laporan", label: "Laporan", icon: BarChart3 },
];

export const secondaryNav = [
  { to: "/asisten", label: "Asisten", icon: MessageCircle },
  { to: "/pengaturan", label: "Pengaturan", icon: Settings },
];
