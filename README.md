# MyFinance — Manajemen Keuangan Pribadi

MyFinance adalah aplikasi web pencatat keuangan pribadi berbahasa Indonesia untuk mencatat pemasukan, pengeluaran, transfer antar dompet, serta memantau posisi saldo. Aplikasi dibangun dengan React, TypeScript, dan Vite; autentikasi menggunakan Google Firebase dan data disimpan di Cloud Firestore.

> Nama aplikasi (`APP_NAME`) dan tagline (`APP_TAGLINE`) tersimpan terpusat di `src/config/app.ts` agar mudah diubah sewaktu-waktu.

## Teknologi

- React 18 dan TypeScript
- Vite
- React Router
- Firebase Authentication dan Cloud Firestore
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React
- Vercel Functions untuk API server chatbot

## Menjalankan proyek

Pastikan Node.js dan npm sudah terpasang.

Salin `.env.example` menjadi `.env.local`, lalu isi konfigurasi Firebase Web App
dengan nilai dari Firebase Console. Jangan commit file `.env.local`.

```bash
npm install
npm run dev
```

Buka alamat yang ditampilkan Vite di terminal, biasanya `http://localhost:5173`.

### Variabel lingkungan

`VITE_API_BASE_URL` bersifat opsional; jika kosong, aplikasi memanggil `/api/chat` pada origin yang sama. Endpoint saat ini tidak membuka CORS lintas-origin. Untuk deployment Vercel, isi `GROQ_API_KEY`, `GROQ_MODEL` (opsional), `OWNER_UID`, dan `FIREBASE_PROJECT_ID` pada pengaturan environment server Vercel. Jangan awali rahasia server dengan `VITE_` atau menyimpannya di bundle frontend.

Perintah lain yang tersedia:

```bash
npm run build    # Memeriksa TypeScript dan membuat build produksi
npm run preview  # Menjalankan preview build produksi
```

## Struktur proyek

```text
src/
├── chat/
│   └── ChatContext.tsx      # State chat aplikasi, sinkronisasi Firestore, dan status draf
├── components/
│   ├── layout/        # Kerangka halaman, sidebar, topbar (breadcrumb dan akun), dan logo
│   ├── settings/      # Pengelolaan kategori transaksi (CategoryManager)
│   ├── transactions/  # Modal tambah/ubah transaksi (TransactionModal)
│   └── ui/            # Komponen UI yang digunakan kembali (FormModal, ConfirmDialog, PageHeader, Section)
├── config/
│   └── app.ts         # Konstanta branding aplikasi (APP_NAME, APP_TAGLINE)
├── auth/
│   ├── AuthContext.tsx    # Sesi Firebase Auth dan login Google
│   └── ProtectedRoute.tsx # Proteksi halaman aplikasi
├── lib/
│   ├── cn.ts          # Helper penggabungan class Tailwind
│   ├── firebase.ts    # Inisialisasi Firebase dan Firestore cache
│   ├── finance.ts     # Selector saldo dompet, ringkasan pemasukan/pengeluaran, dan helper periode
│   ├── icons.tsx      # Peta dan komponen ikon Lucide dinamis
│   └── money.ts       # Utilitas formatRupiah() dan parseRupiah()
├── pages/             # Halaman Login dan halaman aplikasi
├── routes/
│   └── nav.ts         # Konfigurasi navigasi utama dan sekunder
├── store/
│   └── TransactionContext.tsx  # Listener Firestore dan aksi CRUD async
├── types/
│   └── index.ts       # Tipe domain keuangan (Wallet, Category, Transaction)
├── App.tsx            # Definisi rute publik dan terproteksi
├── index.css          # Gaya global dan variabel warna tema
└── main.tsx           # Entry point React (membungkus <App /> dengan AuthProvider)
```

Inisialisasi Firebase berada di `src/lib/firebase.ts`. Firestore menggunakan
persistent local cache. Setelah login, data pengguna berada di subkoleksi:

```text
users/{uid}/wallets/{walletId}
users/{uid}/categories/{categoryId}
users/{uid}/transactions/{transactionId}
users/{uid}/chats/{chatId}
users/{uid}/chats/{chatId}/messages/{messageId}
```

## Halaman aplikasi

| Rute | Halaman | Fungsi |
| --- | --- | --- |
| `/dashboard` | Dashboard | Total saldo semua dompet, saldo per dompet, ringkasan bulan ini, 5 transaksi terakhir, dan tombol cepat tambah transaksi |
| `/transaksi` | Transaksi | Daftar/tabel transaksi dengan filter (bulan, dompet, tipe, kategori), pencarian catatan, dan CRUD pemasukan/pengeluaran/transfer |
| `/dompet` | Dompet | Total saldo keseluruhan, kartu dompet (`Tunai` / `Rekening`) dengan saldo terhitung, CRUD dompet, dan tautan ke riwayat transaksi per dompet |
| `/laporan` | Laporan | Grafik Recharts pemasukan vs pengeluaran per bulan serta pengeluaran per kategori dengan filter bulan (transfer dikecualikan) |
| `/asisten` | Asisten | Tanya jawab dengan ringkasan data keuangan dan draf transaksi yang dikonfirmasi sebelum disimpan |
| `/pengaturan` | Pengaturan | Toggle tema, CRUD kategori, impor data lama dari localStorage, dan penghapusan data cloud |

Semua halaman aplikasi memerlukan login Google. Pengunjung yang belum login hanya
melihat halaman Login; sesi disimpan dengan Firebase Auth local persistence.
Rute `/` diarahkan ke `/dashboard`.

Asisten mengirim maksimal 12 pesan terakhir beserta konteks ringkasan (tanpa
catatan transaksi) ke `/api/chat` dengan Firebase ID token terbaru. Percakapan
disimpan di Firestore pada `users/{uid}/chats/{chatId}`, dengan pesan pada
`users/{uid}/chats/{chatId}/messages/{messageId}`. Provider chat berada di atas
rute agar state dan permintaan tetap hidup saat berpindah halaman. Pesan pengguna
disimpan sebelum API dipanggil; kegagalan API tampil sementara dan tidak disimpan
sebagai pesan. Pesan maksimal 4.000 karakter dan dirender sebagai teks biasa.

Draf divalidasi terhadap dompet dan kategori akun, tetapi tidak pernah disimpan
otomatis. Tombol **Simpan** membuat transaksi lalu menandai draf sebagai saved;
status saving yang tertinggal harus diperiksa di halaman Transaksi dan diselesaikan
manual. Riwayat dapat dihapus per percakapan, atau seluruhnya dari **Pengaturan**
dengan mengetik `HAPUS`. Penghapusan riwayat hanya menyentuh koleksi chats dan
messages, terpisah dari **Hapus Semua Data**.

## Model data dan konvensi

Tipe domain didefinisikan di `src/types/index.ts` (`Wallet`, `Category`, dan `Transaction`):

- **Nominal Rupiah**: Semua nilai uang bertipe integer rupiah (tanpa desimal). Pemformatan dan parsing disediakan di `src/lib/money.ts` (`formatRupiah` memakai `Intl.NumberFormat("id-ID", currency: "IDR")` dan `parseRupiah`).
- **Saldo Dompet**: `Wallet` hanya menyimpan `initialBalance` dengan jenis `"tunai"` atau `"rekening"`. Saldo saat ini selalu dihitung dinamis (`initialBalance + pemasukan - pengeluaran + transfer masuk - transfer keluar`) melalui `computeWalletBalance` / `getWalletBalance`.
- **Transfer**: Transaksi bertipe `"transfer"` memindahkan saldo dari `walletId` ke `toWalletId` (harus berbeda) dan **tidak** dihitung sebagai pemasukan maupun pengeluaran pada ringkasan dan laporan.
- **Format Tanggal**: Field tanggal kalender (`Transaction.date`) menggunakan format `"YYYY-MM-DD"`, sedangkan `createdAt` dan `updatedAt` menggunakan timestamp ISO lengkap.
- **Validasi & Proteksi Hapus**: Nominal wajib `> 0` (integer), dompet atau kategori yang masih dipakai transaksi tidak dapat dihapus, dan pengeluaran/transfer yang membuat saldo dompet menjadi negatif menampilkan peringatan non-blocking.

## Penyimpanan data

`TransactionProvider` di `src/store/TransactionContext.tsx` mendengarkan tiga
koleksi Firestore menggunakan `onSnapshot`. Semua aksi CRUD bersifat async dan
mengembalikan `ActionResult`; kegagalan izin Firestore ditampilkan dengan pesan
yang jelas. Saldo tetap dihitung dari transaksi dan tidak disimpan.

- Data awal cloud kosong. Data lama di localStorage dengan key
  `myfinance:data` dapat diimpor dari halaman **Pengaturan**. Impor memakai ID
  dokumen lama sehingga aman diulang dan tidak menghapus data lokal otomatis.
- Setelah impor berhasil, pengguna dapat menghapus data lokal melalui tombol
  terpisah. **Hapus Semua Data** menghapus ketiga koleksi dalam batch maksimal
  500 dokumen dan memerlukan pengguna mengetik `HAPUS`.
- Status buka/tutup sidebar disimpan di localStorage dengan key
  `myfinance:sidebar`.

## Tema

Tema gelap (`dark`) merupakan tema awal dengan warna aksen hijau zamrud yang didefinisikan pada `src/index.css` (`--accent` untuk `:root` dan `:root.light`). Pengguna dapat beralih antara mode **Gelap** dan **Terang** melalui halaman **Pengaturan** pada bagian **Tampilan** (mengubah class pada elemen `<html>`).
