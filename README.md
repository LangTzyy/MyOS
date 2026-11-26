# MyFinance — Manajemen Keuangan Pribadi

MyFinance adalah aplikasi web manajemen keuangan pribadi (*single-user*) berbahasa Indonesia untuk mencatat transaksi, mengelola dompet, memantau anggaran, target tabungan, dan laporan keuangan. Aplikasi ini dibangun dengan React dan TypeScript menggunakan Vite.

> Nama aplikasi (`APP_NAME`) dan tagline (`APP_TAGLINE`) tersimpan terpusat di `src/config/app.ts` agar mudah diubah sewaktu-waktu.

## Teknologi

- React 18 dan TypeScript
- Vite
- React Router
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React

## Menjalankan proyek

Pastikan Node.js dan npm sudah terpasang.

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite di terminal, biasanya `http://localhost:5173`.

Perintah lain yang tersedia:

```bash
npm run build    # Memeriksa TypeScript dan membuat build produksi
npm run preview  # Menjalankan preview build produksi
```

## Struktur proyek

```text
src/
├── components/
│   ├── layout/      # Kerangka halaman (AppLayout), sidebar, topbar, dan logo
│   └── ui/          # Komponen UI yang digunakan kembali (FormModal, PageHeader, Section)
├── config/
│   └── app.ts       # Konstanta branding aplikasi (APP_NAME, APP_TAGLINE)
├── lib/
│   ├── cn.ts        # Helper penggabungan class Tailwind
│   └── money.ts     # Utilitas formatRupiah() dan parseRupiah()
├── pages/           # Halaman aplikasi (Dashboard, Transaksi, Dompet, Anggaran, Target, Laporan, Pengaturan)
├── routes/
│   └── nav.ts       # Konfigurasi navigasi utama dan sekunder
├── types/
│   └── index.ts     # Tipe domain keuangan (Wallet, Category, Transaction, Budget, SavingsGoal)
├── App.tsx          # Definisi rute
├── index.css        # Gaya global dan variabel warna tema
└── main.tsx         # Entry point React
```

## Halaman aplikasi

| Rute | Halaman | Fungsi |
| --- | --- | --- |
| `/dashboard` | Dashboard | Ringkasan kondisi keuangan pribadi |
| `/transaksi` | Transaksi | Pencatatan pemasukan, pengeluaran, dan transfer antar dompet |
| `/dompet` | Dompet | Pengelolaan akun kas, rekening bank, dan e-wallet |
| `/anggaran` | Anggaran | Pengaturan batas pengeluaran bulanan per kategori |
| `/target` | Target | Pemantauan progres tabungan dan tujuan finansial |
| `/laporan` | Laporan | Analisis arus kas dan ringkasan pengeluaran |
| `/pengaturan` | Pengaturan | Preferensi tampilan (toggle tema Gelap / Terang) |

Akses ke `/` maupun rute lain yang tidak terdaftar akan diarahkan ke `/dashboard`.

## Model data dan konvensi

Tipe domain didefinisikan di `src/types/index.ts` (`Wallet`, `Category`, `Transaction`, `Budget`, dan `SavingsGoal`):

- **Nominal Rupiah**: Semua nilai uang bertipe integer rupiah (tanpa desimal). Pemformatan dan parsing disediakan di `src/lib/money.ts` (`formatRupiah` memakai `Intl.NumberFormat("id-ID", currency: "IDR")` dan `parseRupiah`).
- **Saldo Dompet**: `Wallet` hanya menyimpan `initialBalance`. Saldo terkini dihitung dari `initialBalance` ditambah transaksi terkait, bukan disimpan sebagai field terpisah.
- **Format Tanggal**: Field tanggal kalender (seperti `Transaction.date` dan `SavingsGoal.deadline`) menggunakan format `"YYYY-MM-DD"`, sedangkan `createdAt` dan `updatedAt` menggunakan timestamp ISO lengkap.

## Status implementasi

Proyek ini masih dalam tahap fondasi awal:

- Halaman fitur (`Dashboard`, `Transaksi`, `Dompet`, `Anggaran`, `Target`, `Laporan`) masih berupa placeholder dengan `PageHeader` dan belum berisi logika bisnis.
- Belum ada store/state transaksi maupun integrasi penyimpanan persisten atau backend (seperti Firebase).
- Kontrol pencarian dan notifikasi di topbar masih bersifat placeholder UI.
- Status buka/tutup sidebar tetap tersimpan secara lokal di `localStorage` (`myos:sidebar`).

## Tema

Tema gelap (`dark`) merupakan tema awal dengan warna aksen hijau zamrud yang didefinisikan pada `src/index.css` (`--accent` untuk `:root` dan `:root.light`). Pengguna dapat beralih antara mode **Gelap** dan **Terang** melalui halaman **Pengaturan** pada bagian **Tampilan** (mengubah class pada elemen `<html>`).
