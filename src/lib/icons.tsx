import {
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  Banknote,
  Briefcase,
  Car,
  Coffee,
  Coins,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  Home,
  Landmark,
  Laptop,
  PiggyBank,
  Plane,
  Receipt,
  ShoppingBag,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Zap,
};

export const WALLET_ICON_OPTIONS: [string, string][] = [
  ["Banknote", "Uang Tunai"],
  ["Landmark", "Rekening Bank"],
  ["Wallet", "Dompet"],
  ["CreditCard", "Kartu"],
  ["PiggyBank", "Tabungan"],
];

export const CATEGORY_ICON_OPTIONS: [string, string][] = [
  ["Tag", "Label"],
  ["Briefcase", "Gaji / Kerja"],
  ["Laptop", "Freelance / Laptop"],
  ["Gift", "Bonus / Hadiah"],
  ["TrendingUp", "Investasi"],
  ["Coins", "Uang / Koin"],
  ["Utensils", "Makan & Minuman"],
  ["Coffee", "Kopi / Kafe"],
  ["Car", "Transportasi"],
  ["Receipt", "Tagihan"],
  ["Zap", "Listrik / Utilitas"],
  ["ShoppingBag", "Belanja"],
  ["Film", "Hiburan"],
  ["HeartPulse", "Kesehatan"],
  ["GraduationCap", "Pendidikan"],
  ["Home", "Rumah"],
  ["Plane", "Perjalanan"],
];

export const COLOR_OPTIONS: [string, string][] = [
  ["#10B981", "Hijau Zamrud"],
  ["#3B82F6", "Biru"],
  ["#06B6D4", "Sian"],
  ["#8B5CF6", "Ungu"],
  ["#F59E0B", "Kuning Amber"],
  ["#F97316", "Oranye"],
  ["#EF4444", "Merah"],
  ["#EC4899", "Merah Muda"],
  ["#14B8A6", "Teal"],
  ["#6366F1", "Indigo"],
];

export function DynamicIcon({
  name,
  size = 16,
  className,
}: {
  name?: string;
  size?: number;
  className?: string;
}) {
  const Icon = (name ? ICON_MAP[name] : undefined) ?? Tag;
  return <Icon size={size} className={className} />;
}
