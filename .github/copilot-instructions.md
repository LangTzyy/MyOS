# Aturan project (MyFinance)
- Baca ARCHITECTURE.md sebelum mengubah kode.
- Semua nominal uang bertipe integer rupiah. Jangan pakai desimal.
- Tanggal transaksi memakai string "YYYY-MM-DD". Hanya createdAt/updatedAt yang ISO lengkap.
- Saldo dompet tidak pernah disimpan, selalu dihitung lewat src/lib/finance.ts.
- TypeScript strict, tanpa `any`.
- Jangan hardcode kunci Firebase. Pakai import.meta.env.VITE_FIREBASE_*.
- Gunakan komponen yang ada: PageHeader, Section, FormModal, ConfirmDialog.
- Di akhir setiap tugas jalankan `npm run build` dan perbaiki error TypeScript.
- UI berbahasa Indonesia.