# MyFinance — Manajemen Keuangan Pribadi

MyFinance adalah aplikasi web pencatat keuangan pribadi (*single-user*) berbahasa Indonesia untuk mencatat pemasukan, pengeluaran, transfer antar dompet, serta memantau posisi saldo pada dompet tunai maupun rekening bank. Aplikasi ini dibangun dengan React dan TypeScript menggunakan Vite dan menyimpan data secara lokal di browser (`localStorage`).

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
│   ├── layout/        # Kerangka halaman (AppLayout), sidebar, topbar, dan logo
│   ├── settings/      # Pengelolaan kategori transaksi (CategoryManager)
│   ├── transactions/  # Modal tambah/ubah transaksi (TransactionModal)
│   └── ui/            # Komponen UI yang digunakan kembali (FormModal, ConfirmDialog, PageHeader, Section)
├── config/
│   └── app.ts         # Konstanta branding aplikasi (APP_NAME, APP_TAGLINE)
├── data/
│   └── seed.ts        # Data dummy awal (dompet, kategori, dan transaksi 3 bulan terakhir)
├── lib/
│   ├── cn.ts          # Helper penggabungan class Tailwind
│   ├── finance.ts     # Selector saldo dompet, ringkasan pemasukan/pengeluaran, dan helper periode
│   ├── icons.tsx      # Peta dan komponen ikon Lucide dinamis
│   └── money.ts       # Utilitas formatRupiah() dan parseRupiah()
├── pages/             # Halaman aplikasi (Dashboard, Transactions, Wallets, Reports, Settings)
├── routes/
│   └── nav.ts         # Konfigurasi navigasi utama dan sekunder
├── store/
│   └── TransactionContext.tsx  # React Context + useReducer + persistensi localStorage
├── types/
│   └── index.ts       # Tipe domain keuangan (Wallet, Category, Transaction)
├── App.tsx            # Definisi rute
├── index.css          # Gaya global dan variabel warna tema
└── main.tsx           # Entry point React (membungkus <App /> dengan TransactionProvider)
```

## Halaman aplikasi

| Rute | Halaman | Fungsi |
| --- | --- | --- |
| `/dashboard` | Dashboard | Total saldo semua dompet, saldo per dompet, ringkasan bulan ini, 5 transaksi terakhir, dan tombol cepat tambah transaksi |
| `/transaksi` | Transaksi | Daftar/tabel transaksi dengan filter (bulan, dompet, tipe, kategori), pencarian catatan, dan CRUD pemasukan/pengeluaran/transfer |
| `/dompet` | Dompet | Total saldo keseluruhan, kartu dompet (`Tunai` / `Rekening`) dengan saldo terhitung, CRUD dompet, dan tautan ke riwayat transaksi per dompet |
| `/laporan` | Laporan | Grafik Recharts pemasukan vs pengeluaran per bulan serta pengeluaran per kategori dengan filter bulan (transfer dikecualikan) |
| `/pengaturan` | Pengaturan | Toggle tema (Gelap/Terang), CRUD kategori transaksi, serta tombol Reset ke Data Dummy dan Hapus Semua Data |

Akses ke `/` maupun rute lain yang tidak terdaftar akan diarahkan ke `/dashboard`.

## Model data dan konvensi

Tipe domain didefinisikan di `src/types/index.ts` (`Wallet`, `Category`, dan `Transaction`):

- **Nominal Rupiah**: Semua nilai uang bertipe integer rupiah (tanpa desimal). Pemformatan dan parsing disediakan di `src/lib/money.ts` (`formatRupiah` memakai `Intl.NumberFormat("id-ID", currency: "IDR")` dan `parseRupiah`).
- **Saldo Dompet**: `Wallet` hanya menyimpan `initialBalance` dengan jenis `"tunai"` atau `"rekening"`. Saldo saat ini selalu dihitung dinamis (`initialBalance + pemasukan - pengeluaran + transfer masuk - transfer keluar`) melalui `computeWalletBalance` / `getWalletBalance`.
- **Transfer**: Transaksi bertipe `"transfer"` memindahkan saldo dari `walletId` ke `toWalletId` (harus berbeda) dan **tidak** dihitung sebagai pemasukan maupun pengeluaran pada ringkasan dan laporan.
- **Format Tanggal**: Field tanggal kalender (`Transaction.date`) menggunakan format `"YYYY-MM-DD"`, sedangkan `createdAt` dan `updatedAt` menggunakan timestamp ISO lengkap.
- **Validasi & Proteksi Hapus**: Nominal wajib `> 0` (integer), dompet atau kategori yang masih dipakai transaksi tidak dapat dihapus, dan pengeluaran/transfer yang membuat saldo dompet menjadi negatif menampilkan peringatan non-blocking.

## Penyimpanan data

State dikelola oleh `TransactionProvider` di `src/store/TransactionContext.tsx` dan disimpan secara otomatis di browser menggunakan `localStorage` dengan key `myfinance:data`.

- Jika `localStorage` kosong atau berisi JSON yang tidak valid, aplikasi otomatis memuat data contoh dari `src/data/seed.ts` (3 dompet: `Dompet Tunai`, `BCA`, `BRI`; 10 kategori; serta 50 transaksi dalam 3 bulan terakhir dari tanggal saat ini).
- Pengguna dapat mengembalikan data contoh lewat **Reset ke Data Dummy** atau mengosongkan seluruh data lewat **Hapus Semua Data** di halaman **Pengaturan**.
- Status buka/tutup sidebar disimpan di `localStorage` (`myos:sidebar`).

## Tema

Tema gelap (`dark`) merupakan tema awal dengan warna aksen hijau zamrud yang didefinisikan pada `src/index.css` (`--accent` untuk `:root` dan `:root.light`). Pengguna dapat beralih antara mode **Gelap** dan **Terang** melalui halaman **Pengaturan** pada bagian **Tampilan** (mengubah class pada elemen `<html>`).
