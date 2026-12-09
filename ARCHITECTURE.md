# ARCHITECTURE — MyFinance

Dokumen ini mendefinisikan arsitektur, kontrak data, aturan bisnis, dan panduan *maintenance* aplikasi **MyFinance** pada kondisi terkini agar pengembangan lanjutan lebih cepat dan aman.

---

## 1. Gambaran Umum & Lingkup

**MyFinance** adalah aplikasi web pencatat keuangan pribadi berbahasa Indonesia yang berjalan sebagai SPA sisi klien. Pengguna masuk dengan akun Google melalui Firebase Authentication; data tersimpan di Cloud Firestore dan disinkronkan real-time.

### Lingkup Aktif
- Pencatatan transaksi **Pemasukan** (`income`), **Pengeluaran** (`expense`), dan **Transfer antar dompet** (`transfer`).
- Pengelolaan **Dompet** dengan jenis **Tunai** (`tunai`) dan **Rekening** (`rekening`), dengan saldo yang selalu dihitung dinamis dari transaksi.
- Pengelolaan **Kategori** pemasukan dan pengeluaran (ikon Lucide + warna).
- Ringkasan **Dashboard** dan grafik **Laporan** (Recharts).
- Pengaturan **Tema** (Gelap / Terang), **Kategori**, impor data lokal lama, serta penghapusan data cloud.
- **Asisten Keuangan** di `/asisten` untuk bertanya tentang ringkasan keuangan dan menyiapkan draf transaksi yang harus dikonfirmasi pengguna.

### Di Luar Lingkup (Tidak Ada Saat Ini)
- Fitur Anggaran (*Budget*), Target Tabungan (*SavingsGoal*), atau jenis dompet e-wallet terpisah.

---

## 2. Stack Teknologi & Konfigurasi

Dari `package.json` dan `tsconfig.json`:
- **UI & Bahasa**: React 18 (`^18.3.1`), TypeScript (`^5.5.3`, `strict: true`), Vite (`^5.4.0`).
- **Routing**: `react-router-dom` (`^6.26.0`).
- **Firebase**: Firebase Authentication dan Cloud Firestore (`firebase`).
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
 ??? BrowserRouter
      ??? AuthProvider (Firebase Auth, browserLocalPersistence)
           ??? App.tsx
                ??? TransactionProvider ? ChatProvider ? Routes
                     ??? /login -> Login.tsx
                     ??? ProtectedRoute
                          ??? AppLayout (sidebar tunggal + Topbar + Outlet)
                                ??? /dashboard   -> Dashboard.tsx
                                ??? /transaksi   -> Transactions.tsx (+ TransactionModal)
                                ??? /dompet      -> Wallets.tsx
                                ??? /laporan     -> Reports.tsx
                                ??? /asisten     -> Assistant.tsx
                                ??? /pengaturan  -> Settings.tsx (+ CategoryManager)
```

Prinsip utama:
1. **Single Source of Truth**: Data pengguna tersimpan per UID di Firestore; `TransactionContext` menerima pembaruan real-time melalui satu listener untuk setiap koleksi.
2. **Derived State**: Saldo dompet, total pemasukan, total pengeluaran, dan selisih tidak pernah disimpan ke state/storage; semuanya dihitung melalui *pure functions* di `src/lib/finance.ts`.
3. **Zero `any`**: Seluruh kode TypeScript mengikuti mode `strict` tanpa tipe `any`.

---

## 4. Peta File & Tanggung Jawab

| Path | Peran |
| --- | --- |
| `index.html` | Root HTML (`lang="id"`, `class="dark"`, font Inter, judul halaman) |
| `tailwind.config.js` | Mapping token warna CSS variables ke utilitas Tailwind (`bg`, `surface`, `elevated`, `line`, `fg`, `sub`, `muted`, `accent`) |
| `src/index.css` | Definisi CSS variables tema gelap (`:root`) dan tema terang (`:root.light`) |
| `src/main.tsx` | Entry point; membungkus `<App />` dengan `BrowserRouter` dan `AuthProvider` |
| `src/App.tsx` | Definisi halaman login dan rute aplikasi terproteksi |
| `src/auth/AuthContext.tsx` | Sesi Firebase Auth, persistensi lokal, login Google, dan logout |
| `src/auth/ProtectedRoute.tsx` | Loading auth dan proteksi halaman untuk pengguna belum login |
| `src/lib/firebase.ts` | Inisialisasi Firebase dari `VITE_FIREBASE_*` dan Firestore persistent local cache |
| `src/config/app.ts` | Konstanta branding terpusat (`APP_NAME`, `APP_TAGLINE`) |
| `src/routes/nav.ts` | Daftar menu sidebar (`mainNav` dan `secondaryNav`) beserta ikon Lucide |
| `src/types/index.ts` | Definisi tipe domain (`Wallet`, `Category`, `Transaction`, `WalletType`, `CategoryType`, `TransactionType`) |
| `src/store/TransactionContext.tsx` | Listener Firestore, aksi CRUD async, impor lokal, dan hook `useTransactions()` |
| `src/chat/ChatContext.tsx` | Provider state chat aplikasi, listener Firestore, pengiriman pesan, paging, dan status draf |
| `src/lib/cn.ts` | Helper `cn()` pembungkus `clsx` |
| `src/lib/money.ts` | `formatRupiah()` (tanpa desimal, locale `id-ID`) dan `parseRupiah()` |
| `src/lib/finance.ts` | Kalkulasi saldo, ringkasan periode, daftar bulan, serta cek pemakaian dompet/kategori |
| `src/lib/chatContext.ts` | Menyusun konteks chatbot berisi saldo, kategori, dan ringkasan tiga bulan dalam zona WIB tanpa catatan transaksi |
| `src/lib/icons.tsx` | Peta ikon Lucide (`ICON_MAP`), opsi pilihan ikon/warna, dan komponen `<DynamicIcon />` |
| `src/components/layout/AppLayout.tsx` | Shell aplikasi: satu sidebar responsif, topbar, status loading/error, dan transisi halaman |
| `src/components/layout/Sidebar.tsx` | Navigasi kiri yang selalu tersedia, logo, profil, menu utama/sekunder, dan kontrol ciut/lebarkan |
| `src/components/layout/Topbar.tsx` | Breadcrumb dinamis dan avatar akun; tidak merender tombol hamburger |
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
| `src/pages/Assistant.tsx` | Chat API, konteks keuangan, validasi dan konfirmasi draf transaksi di sisi klien |
| `src/pages/Settings.tsx` | Pengaturan tema, manajemen kategori, impor data lokal, dan hapus semua data cloud |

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
- **Pengeluaran per Kategori** (`getExpenseByCategory`): hanya menjumlah transaksi `"expense"`; transfer dikecualikan.

### Aturan Validasi & Integritas
- **Nominal**: harus bilangan bulat `> 0` pada transaksi; saldo awal dompet harus bilangan bulat `>= 0`. Input diparsing dengan `parseRupiah()` dan ditampilkan dengan `formatRupiah()`.
- **Proteksi Penghapusan**:
  - Dompet yang masih dirujuk oleh `tx.walletId` atau `tx.toWalletId` (`isWalletUsed`) tidak dapat dihapus.
  - Kategori yang masih dirujuk oleh `tx.categoryId` (`isCategoryUsed`) tidak dapat dihapus.
- **Peringatan Saldo Negatif (Non-Blocking)**: Pada `TransactionModal`, jika transaksi `expense` atau `transfer` akan membuat proyeksi saldo dompet asal `< 0` (dengan memperhitungkan pembalikan nilai lama saat mode edit), modal menampilkan banner peringatan kuning tanpa memblokir tombol simpan.

---

## 6. Autentikasi, State Management & Penyimpanan

### Firebase

`src/lib/firebase.ts` membaca seluruh konfigurasi dari variabel `VITE_FIREBASE_*`.
Salin `.env.example` ke `.env.local` dan isi dari Firebase Console; jangan commit
nilai konfigurasi lokal. Firestore diinisialisasi dengan `persistentLocalCache()`.
Firebase Auth memakai `browserLocalPersistence` dan Google popup sign-in.

Data disimpan dalam koleksi per pengguna:

```text
users/{uid}/wallets/{walletId}
users/{uid}/categories/{categoryId}
users/{uid}/transactions/{transactionId}
users/{uid}/chats/{chatId}
users/{uid}/chats/{chatId}/messages/{messageId}
```

Transfer tetap satu dokumen transaksi dengan `walletId` dan `toWalletId`.

### `TransactionContext` (`src/store/TransactionContext.tsx`)
Hook `useTransactions()` menyediakan:
- **State**: `wallets`, `categories`, `transactions`.
- **Loading dan Error**: `loading` menjadi `false` setelah snapshot pertama ketiga koleksi diterima; error listener ditampilkan di UI.
- **Aksi CRUD**: seluruh aksi dompet, kategori, dan transaksi async serta mengembalikan `Promise<ActionResult>`. Error `permission-denied` menampilkan instruksi pemeriksaan Firestore security rules.
- **Selector**: `getWalletBalance(walletId)`, `getTotalBalance()`.
- **Utilitas Data**: impor data lama berdasarkan ID dokumen lokal dan `clearAll()` dengan `writeBatch` maksimal 500 dokumen per batch.

Satu `useEffect` yang bergantung pada `user.uid` membuat satu listener untuk
setiap subkoleksi dan membersihkan ketiganya melalui fungsi unsubscribe.

Chat menyimpan metadata `{ title, createdAt, updatedAt }` dan pesan `{ role, content,
createdAt, draft?, draftStatus?, savedTransactionId? }` di subkoleksi tersebut.
Timestamp chat memakai `serverTimestamp()`. Daftar dibatasi 30 percakapan terbaru;
pesan memuat 100 terakhir dan dapat dimuat lebih lama. `ChatProvider` berada di
dalam `AuthProvider` dan provider transaksi, di atas `Routes`, sehingga kiriman
tetap selesai ketika halaman berubah. Pesan dibatasi 4.000 karakter dan dirender
sebagai teks biasa. Tidak ada isi chat di localStorage/sessionStorage.

Pesan pengguna tersimpan sebelum API dipanggil. Balasan API gagal hanya menjadi
error sementara di UI. Draf tidak disimpan otomatis; status pending disimpan
bersama pesan, lalu berubah menjadi saving sebelum transaksi dibuat, dan menjadi
saved/cancelled setelah keputusan pengguna. Status saving yang tertinggal perlu
diperiksa di halaman Transaksi dan diselesaikan manual. Penghapusan riwayat chat
tersedia per percakapan dan melalui Pengaturan (ketik `HAPUS`); aksi ini hanya
menghapus chats dan messages dalam batch maksimal 500 dokumen.

### Kunci Penyimpanan Browser
- `"myfinance:data"`: hanya dipakai untuk membaca dan mengimpor data versi lokal yang sudah ada. Data tidak dihapus otomatis; pengguna dapat menghapusnya setelah impor berhasil.
- `"myos:sidebar"`: menyimpan status sidebar (`"1"` untuk ramping/ciut, `"0"` untuk lebar). Key ini baru ditulis setelah pengguna mengubah mode; sebelum ada pilihan, mode awal mengikuti lebar layar.

---

## 7. Routing, Navigasi, & Konvensi UI

### Rute & Deep-Link
- Rute aktif: `/dashboard`, `/transaksi`, `/dompet`, `/laporan`, `/asisten`, `/pengaturan`.
- Halaman **Dompet** menautkan setiap kartu ke `/transaksi?dompet=<walletId>`. Halaman **Transaksi** membaca query param `dompet` untuk memfilter daftar transaksi dompet tersebut secara otomatis, dan menyinkronkan perubahan filter dompet dengan URL.

### Shell dan Navigasi Responsif
- Aplikasi memakai satu sidebar kiri pada layar besar. Di mobile, navigasi bawah menampilkan empat menu utama dan tombol **Lainnya** yang membuka menu Asisten dan Pengaturan.
- Lebar sidebar lebar adalah 240 px dan mode ramping 64 px. Pada layar mulai 1024 px, mode awal lebar; di bawah 1024 px, mode awal ramping. Bila belum ada preferensi tersimpan, perubahan ukuran layar menyesuaikan mode awal tersebut.
- Di bawah 1024 px, sidebar ramping tetap mengambil ruang 64 px di layout. Ketika dilebarkan, sidebar tampil tetap di atas konten dengan overlay gelap; memilih menu atau overlay menutupnya kembali ke mode ramping tanpa menggeser konten.
- Tombol ciut/lebarkan berada di bagian atas sidebar. Mode ramping menampilkan ikon menu dengan `title` sebagai tooltip. Menu diambil dari `mainNav` dan `secondaryNav` pada `src/routes/nav.ts`; menu sekunder diletakkan di bagian bawah daftar dan halaman aktif ditandai oleh `NavLink`.
- Sidebar dan halaman menggunakan token tema dari `src/index.css`. Modal berbentuk bottom sheet mempertahankan padding safe-area agar konten aksi tidak masuk ke area sistem perangkat.

### Komponen UI Reusable
- **`FormModal`**: Mendukung `fields` statis maupun fungsi `(values) => Field[]`, `visible` per field, `onFieldChange` (untuk menyinkronkan nilai field dependen seperti mengganti `categoryId`/`toWalletId` saat `type` berubah), `validate` (error inline per field atau `_form`), dan `warning` (banner peringatan non-blocking).
- **`ConfirmDialog`**: Digunakan untuk konfirmasi hapus; mendukung alasan pemblokiran, operasi async, serta keyword `HAPUS` pada penghapusan semua data.
- **Shell navigasi**: `AppLayout` mengatur sidebar, topbar, konten rute, dan overlay sidebar pada layar sempit. `Sidebar` mengatur tampilan ramping/lebar dan menutup kembali setelah navigasi pada layar sempit.
- **Tema**: Menggunakan CSS variables RGB triplets (`--bg`, `--surface`, `--elevated`, `--line`, `--fg`, `--sub`, `--muted`, `--accent`) sehingga seluruh komponen Tailwind maupun chart Recharts (`stroke="rgb(var(--line))"`, `fill="rgb(var(--accent))"`, dll.) beradaptasi otomatis antara mode Gelap dan Terang.

### Asisten Keuangan
- Halaman `/asisten` memanggil `/api/chat` dengan Firebase ID token baru dari `auth.currentUser.getIdToken()` pada setiap permintaan. `VITE_API_BASE_URL` dapat mengatur base URL; endpoint saat ini dipanggil dari origin yang sama dan tidak membuka CORS lintas-origin.
- Konteks berisi tanggal WIB, saldo dompet dari `computeWalletBalance`, daftar kategori, dan ringkasan tiga bulan dari `getTotals` serta `getExpenseByCategory`. Catatan transaksi tidak dikirim dan konteks dibatasi di bawah 8.000 karakter.
- Riwayat percakapan dan status draf disimpan di Firestore melalui `ChatProvider`; maksimal 12 pesan terakhir dikirim ke API. Balasan dirender sebagai teks biasa.
- Draf tidak pernah disimpan otomatis. Klien mencocokkan dompet dan kategori dengan data pengguna, memvalidasi nominal/tanggal, lalu pengguna memilih **Simpan** atau **Ubah** sebelum transaksi ditulis.
- Konfigurasi server chatbot (`GROQ_API_KEY`, `GROQ_MODEL`, `OWNER_UID`, `FIREBASE_PROJECT_ID`) disimpan sebagai environment variables server di Vercel. Jangan memasukkan kunci Groq ke variabel `VITE_*` atau bundle frontend.

---

## 8. Panduan Maintenance & Pengembangan Lanjutan

### Mengubah Nama / Branding Aplikasi
- Ubah `APP_NAME` dan `APP_TAGLINE` di `src/config/app.ts` (otomatis memperbarui `Logo` dan breadcrumb `Topbar`).
- Perbarui `<title>` di `index.html` dan teks di `README.md` jika mengganti nama.

### Menambah Halaman / Fitur Baru (mis. Anggaran atau Target)
1. Tambahkan tipe di `src/types/index.ts`, lalu perbarui state, listener, dan aksi Firestore di `src/store/TransactionContext.tsx`.
2. Buat halaman baru di `src/pages/`, daftarkan rute di `src/App.tsx`, dan tambahkan item menu di `src/routes/nav.ts`.
3. Gunakan `PageHeader`, `Section`, `FormModal`, dan `ConfirmDialog` agar konsisten.

### Catatan Teknis Saat Ini
- **Ukuran Bundle Produksi**: Build saat migrasi menghasilkan JS utama sekitar 1.56 MB (420 kB gzip), termasuk Firebase, Recharts, dan Framer Motion. Jika perlu, halaman laporan dapat di-*lazy load* atau vendor dipisahkan dengan `manualChunks` di `vite.config.ts`.
- **Migrasi Data Lokal**: Impor memakai ID dokumen dari data `myfinance:data`, sehingga operasi impor ulang memperbarui dokumen yang sama dan tidak menduplikasi data.
