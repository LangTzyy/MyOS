# ARCHITECTURE — MyFinance

Dokumen ini mendefinisikan arsitektur, kontrak data, aturan bisnis, dan panduan *maintenance* aplikasi **MyFinance** pada kondisi terkini agar pengembangan lanjutan lebih cepat dan aman.

---

## 1. Gambaran Umum & Lingkup

**MyFinance** adalah aplikasi web pencatat keuangan pribadi (*single-user*) berbahasa Indonesia yang berjalan sepenuhnya di sisi klien (*client-side SPA*) dengan penyimpanan lokal browser (`localStorage`).

### Lingkup Aktif
- Pencatatan transaksi **Pemasukan** (`income`), **Pengeluaran** (`expense`), dan **Transfer antar dompet** (`transfer`).
- Pengelolaan **Dompet** dengan jenis **Tunai** (`tunai`) dan **Rekening** (`rekening`), dengan saldo yang selalu dihitung dinamis dari transaksi.
- Pengelolaan **Kategori** pemasukan dan pengeluaran (ikon Lucide + warna).
- Ringkasan **Dashboard** dan grafik **Laporan** (Recharts).
- Pengaturan **Tema** (Gelap / Terang), **Kategori**, serta **Reset / Hapus Data**.

### Di Luar Lingkup (Tidak Ada Saat Ini)
- Autentikasi multi-user, backend/API, atau sinkronisasi cloud/Firebase.
- Fitur Anggaran (*Budget*), Target Tabungan (*SavingsGoal*), atau jenis dompet e-wallet terpisah.

---

## 2. Stack Teknologi & Konfigurasi

Dari `package.json` dan `tsconfig.json`:
- **UI & Bahasa**: React 18 (`^18.3.1`), TypeScript (`^5.5.3`, `strict: true`), Vite (`^5.4.0`).
- **Routing**: `react-router-dom` (`^6.26.0`).
- **Styling & Animasi**: Tailwind CSS (`^3.4.10`, `darkMode: "class"`), `clsx`, `framer-motion` (`^11.3.0`).
- **Visualisasi & Ikon**: `recharts` (`^2.12.7`), `lucide-react` (`^0.439.0`).

Perintah pengembangan:
- `npm run dev` — menjalankan Vite dev server.
- `npm run build` — menjalankan `tsc -b && vite build` (wajib lolos sebelum rilis/merge).
- `npm run preview` — preview hasil build produksi di folder `dist/`.

---

## 3. Arsitektur & Alur Data

```text
main.tsx
 └── BrowserRouter
      └── TransactionProvider (useReducer + localStorage "myfinance:data")
           └── App.tsx (Routes)
                └── AppLayout (Sidebar + Topbar + Outlet)
                      ├── /dashboard   -> Dashboard.tsx
                      ├── /transaksi   -> Transactions.tsx (+ TransactionModal)
                      ├── /dompet      -> Wallets.tsx
                      ├── /laporan     -> Reports.tsx
                      └── /pengaturan  -> Settings.tsx (+ CategoryManager)
```

Prinsip utama:
1. **Single Source of Truth**: Seluruh data (`wallets`, `categories`, `transactions`) hidup di `TransactionContext` dan langsung disinkronkan ke `localStorage`.
2. **Derived State**: Saldo dompet, total pemasukan, total pengeluaran, dan selisih tidak pernah disimpan ke state/storage; semuanya dihitung melalui *pure functions* di `src/lib/finance.ts`.
3. **Zero `any`**: Seluruh kode TypeScript mengikuti mode `strict` tanpa tipe `any`.

---

## 4. Peta File & Tanggung Jawab

| Path | Peran |
| --- | --- |
| `index.html` | Root HTML (`lang="id"`, `class="dark"`, font Inter, judul halaman) |
| `tailwind.config.js` | Mapping token warna CSS variables ke utilitas Tailwind (`bg`, `surface`, `elevated`, `line`, `fg`, `sub`, `muted`, `accent`) |
| `src/index.css` | Definisi CSS variables tema gelap (`:root`) dan tema terang (`:root.light`) |
| `src/main.tsx` | Entry point; membungkus `<App />` dengan `BrowserRouter` dan `TransactionProvider` |
| `src/App.tsx` | Definisi rute SPA di bawah `AppLayout` dengan redirect `/` dan `*` ke `/dashboard` |
| `src/config/app.ts` | Konstanta branding terpusat (`APP_NAME`, `APP_TAGLINE`) |
| `src/routes/nav.ts` | Daftar menu sidebar (`mainNav` dan `secondaryNav`) beserta ikon Lucide |
| `src/types/index.ts` | Definisi tipe domain (`Wallet`, `Category`, `Transaction`, `WalletType`, `CategoryType`, `TransactionType`) |
| `src/data/seed.ts` | `createSeedData()` menghasilkan data contoh awal (3 dompet, 10 kategori, 50 transaksi dalam 3 bulan terakhir dari tanggal saat ini) |
| `src/store/TransactionContext.tsx` | `TransactionProvider` (`useReducer` + `localStorage`) dan hook `useTransactions()` |
| `src/lib/cn.ts` | Helper `cn()` pembungkus `clsx` |
| `src/lib/money.ts` | `formatRupiah()` (tanpa desimal, locale `id-ID`) dan `parseRupiah()` |
| `src/lib/finance.ts` | Kalkulasi saldo, ringkasan periode, daftar bulan, serta cek pemakaian dompet/kategori |
| `src/lib/icons.tsx` | Peta ikon Lucide (`ICON_MAP`), opsi pilihan ikon/warna, dan komponen `<DynamicIcon />` |
| `src/components/layout/AppLayout.tsx` | Shell responsif (sidebar collapsible desktop, drawer mobile, sticky topbar, transisi halaman) |
| `src/components/layout/Sidebar.tsx` | Navigasi kiri, logo, footer profil, tombol collapse/expand |
| `src/components/layout/Topbar.tsx` | Tombol menu mobile, breadcrumb dinamis, tombol cari/notifikasi (UI placeholder) |
| `src/components/layout/Logo.tsx` | SVG monogram `M` + teks `APP_NAME` dan `APP_TAGLINE` |
| `src/components/ui/PageHeader.tsx` | Header halaman seragam (judul, subjudul, tombol aksi opsional) |
| `src/components/ui/Section.tsx` | Kontainer kartu section dengan judul dan slot aksi opsional |
| `src/components/ui/FormModal.tsx` | Modal form generik dengan dukungan field dinamis, validasi inline, dan banner peringatan non-blocking |
| `src/components/ui/ConfirmDialog.tsx` | Modal konfirmasi hapus/aksi destruktif dan tampilan pesan blokir (`blockedMessage`) |
| `src/components/transactions/TransactionModal.tsx` | Pembungkus `FormModal` khusus tambah/ubah transaksi (termasuk logika transfer & peringatan saldo negatif) |
| `src/components/settings/CategoryManager.tsx` | Komponen CRUD kategori pemasukan dan pengeluaran di halaman Pengaturan |
| `src/pages/Dashboard.tsx` | Ringkasan total saldo, metrik bulan berjalan, saldo per dompet, 5 transaksi terakhir, aksi cepat tambah transaksi |
| `src/pages/Transactions.tsx` | Daftar/tabel transaksi terurut terbaru, filter multi-kriteria, pencarian, dan CRUD transaksi |
| `src/pages/Wallets.tsx` | Total saldo, kartu dompet, CRUD dompet, dan navigasi ke transaksi per dompet |
| `src/pages/Reports.tsx` | Filter bulan, metrik ringkas, chart Recharts arus kas bulanan & pengeluaran per kategori |
| `src/pages/Settings.tsx` | Pengaturan tema Gelap/Terang, manajemen kategori, Reset ke Data Dummy, Hapus Semua Data |

---

## 5. Model Data & Aturan Bisnis

### Entitas (`src/types/index.ts`)
1. **`Wallet`**:
   - `type`: `"tunai" | "rekening"`
   - `initialBalance`: integer rupiah (`>= 0`)
   - Saldo terkini **tidak disimpan** di objek `Wallet`.
2. **`Category`**:
   - `type`: `"income" | "expense"`
   - `icon` (nama key di `ICON_MAP` pada `src/lib/icons.tsx`) dan `color` (hex string).
3. **`Transaction`**:
   - `type`: `"income" | "expense" | "transfer"`
   - `amount`: integer rupiah (`> 0`)
   - `date`: string kalender `"YYYY-MM-DD"` (tanpa komponen jam)
   - `walletId`: wajib (dompet sumber untuk `expense`/`transfer`, dompet penerima untuk `income`)
   - `toWalletId`: wajib bila `type === "transfer"` dan harus berbeda dari `walletId`
   - `categoryId`: wajib bila `type !== "transfer"` (harus sesuai tipe `income`/`expense`), `undefined` bila `transfer`
   - `note`: opsional
   - `createdAt`, `updatedAt`: ISO 8601 lengkap (`new Date().toISOString()`).

### Aturan Perhitungan (`src/lib/finance.ts`)
- **Saldo Dompet** (`computeWalletBalance`):
  $$\text{saldo} = \text{initialBalance} + \sum \text{income} - \sum \text{expense} + \sum \text{transfer masuk} - \sum \text{transfer keluar}$$
- **Total Saldo** (`computeTotalBalance`): penjumlahan saldo seluruh dompet.
- **Total Pemasukan, Pengeluaran, & Selisih** (`getTotals(transactions, period?)`):
  - Hanya menghitung transaksi `"income"` dan `"expense"`.
  - Transaksi `"transfer"` **tidak pernah** dihitung sebagai pemasukan maupun pengeluaran.

### Aturan Validasi & Integritas
- **Nominal**: harus bilangan bulat `> 0` pada transaksi; saldo awal dompet harus bilangan bulat `>= 0`. Input diparsing dengan `parseRupiah()` dan ditampilkan dengan `formatRupiah()`.
- **Proteksi Penghapusan**:
  - Dompet yang masih dirujuk oleh `tx.walletId` atau `tx.toWalletId` (`isWalletUsed`) tidak dapat dihapus.
  - Kategori yang masih dirujuk oleh `tx.categoryId` (`isCategoryUsed`) tidak dapat dihapus.
- **Peringatan Saldo Negatif (Non-Blocking)**: Pada `TransactionModal`, jika transaksi `expense` atau `transfer` akan membuat proyeksi saldo dompet asal `< 0` (dengan memperhitungkan pembalikan nilai lama saat mode edit), modal menampilkan banner peringatan kuning tanpa memblokir tombol simpan.

---

## 6. State Management & Penyimpanan Lokal

### `TransactionContext` (`src/store/TransactionContext.tsx`)
Hook `useTransactions()` menyediakan:
- **State**: `wallets`, `categories`, `transactions`.
- **Aksi Dompet**: `addWallet`, `updateWallet`, `deleteWallet` (mengembalikan `ActionResult`).
- **Aksi Kategori**: `addCategory`, `updateCategory`, `deleteCategory` (mengembalikan `ActionResult`).
- **Aksi Transaksi**: `addTransaction`, `updateTransaction`, `deleteTransaction`.
- **Selector**: `getWalletBalance(walletId)`, `getTotalBalance()`.
- **Utilitas Data**: `resetToSeed()`, `clearAll()`.

### Kunci `localStorage`
- `"myfinance:data"`: menyimpan objek JSON `{ wallets, categories, transactions }`. Saat startup, `loadInitialState()` melakukan `JSON.parse` dalam `try/catch` dan memvalidasi bentuk data lewat `isTransactionState()`. Jika kosong, rusak, atau tidak valid, otomatis fallback ke `createSeedData()`.
- `"myos:sidebar"`: menyimpan status *collapsed* sidebar desktop (`"1"` / `"0"`). *(Catatan: prefix masih `myos:` dari template awal).*

---

## 7. Routing, Navigasi, & Konvensi UI

### Rute & Deep-Link
- Rute aktif: `/dashboard`, `/transaksi`, `/dompet`, `/laporan`, `/pengaturan`.
- Halaman **Dompet** menautkan setiap kartu ke `/transaksi?dompet=<walletId>`. Halaman **Transaksi** membaca query param `dompet` untuk memfilter daftar transaksi dompet tersebut secara otomatis, dan menyinkronkan perubahan filter dompet dengan URL.

### Komponen UI Reusable
- **`FormModal`**: Mendukung `fields` statis maupun fungsi `(values) => Field[]`, `visible` per field, `onFieldChange` (untuk menyinkronkan nilai field dependen seperti mengganti `categoryId`/`toWalletId` saat `type` berubah), `validate` (error inline per field atau `_form`), dan `warning` (banner peringatan non-blocking).
- **`ConfirmDialog`**: Digunakan untuk semua konfirmasi penghapusan dan reset/hapus semua data. Mendukung `blockedMessage` untuk menampilkan alasan penolakan ketika entitas masih digunakan.
- **Tema**: Menggunakan CSS variables RGB triplets (`--bg`, `--surface`, `--elevated`, `--line`, `--fg`, `--sub`, `--muted`, `--accent`) sehingga seluruh komponen Tailwind maupun chart Recharts (`stroke="rgb(var(--line))"`, `fill="rgb(var(--accent))"`, dll.) beradaptasi otomatis antara mode Gelap dan Terang.

---

## 8. Panduan Maintenance & Pengembangan Lanjutan

### Mengubah Nama / Branding Aplikasi
- Ubah `APP_NAME` dan `APP_TAGLINE` di `src/config/app.ts` (otomatis memperbarui `Logo` dan breadcrumb `Topbar`).
- Perbarui `<title>` di `index.html` dan teks di `README.md` jika mengganti nama.

### Menambah Halaman / Fitur Baru (mis. Anggaran atau Target)
1. Tambahkan tipe di `src/types/index.ts` dan state/aksi reducer di `src/store/TransactionContext.tsx` (jangan lupa perbarui `isTransactionState` serta `createSeedData` / `clearAll` agar data lama di `localStorage` tetap aman bermigrasi).
2. Buat halaman baru di `src/pages/`, daftarkan rute di `src/App.tsx`, dan tambahkan item menu di `src/routes/nav.ts`.
3. Gunakan `PageHeader`, `Section`, `FormModal`, dan `ConfirmDialog` agar konsisten.

### Migrasi ke Backend / Firebase di Masa Depan
- Seluruh halaman UI hanya berkomunikasi dengan `useTransactions()` dan fungsi murni di `src/lib/finance.ts`.
- Untuk berpindah dari `localStorage` ke API atau Firestore, cukup ubah implementasi di dalam `src/store/TransactionContext.tsx` (dan tambahkan state `loading`/`error` jika asinkron) tanpa perlu mengubah logika UI di tiap halaman.

### Catatan Teknis Saat Ini
- **Topbar Search & Notifications**: Tombol pencarian (`⌘K`) dan ikon lonceng notifikasi di `src/components/layout/Topbar.tsx` saat ini masih berupa UI statis (belum terhubung ke command palette atau daftar notifikasi).
- **Ukuran Bundle Produksi**: `vite build` menghasilkan 1 JS chunk utama sekitar ~763 kB (terutama karena `recharts` dan `framer-motion`). Jika diperlukan di masa depan, halaman `Reports.tsx` dapat di-*lazy load* dengan `React.lazy` atau dikonfigurasi `manualChunks` di `vite.config.ts`.
- **Migrasi Data `localStorage` Lama**: Jika skema `TransactionState` berubah di masa mendatang dan perlu mempertahankan data user lama alih-alih fallback ke `createSeedData()`, tambahkan fungsi migrasi eksplisit sebelum `isTransactionState()` atau gunakan key berversi (mis. `"myfinance:data:v2"`).
