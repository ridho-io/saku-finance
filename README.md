# Saku — Aplikasi Manajemen Keuangan Pribadi

Saku adalah aplikasi manajemen keuangan pribadi *mobile-first* yang dirancang nyaman dipakai di HP Android (via Capacitor APK maupun Web PWA) dan tetap responsif di browser desktop.

## Fitur Utama

- **Dashboard & Dompet Kartu:** Ringkasan saldo, pintasan cepat yang bisa diatur, kartu insight geser, daftar transaksi dengan filter & pencarian, serta tumpukan kartu dompet bank & e-wallet interaktif.
- **Pencatatan Cepat + AI (Kira):** Input manual dengan kalkulator bawaan, ketik natural (*"makan siang 25rb pakai GoPay"*), rekam suara, scan foto struk, serta asisten keuangan pribadi dengan proyeksi anggaran bulanan.
- **Modul Keuangan Lengkap:** Anggaran kategori, cicilan & tagihan rutin (pengingat H-1), target tabungan, catatan hutang & piutang, aset & kekayaan bersih, kalender transaksi, serta Patungan (*Split Bill*).
- **Sinkronisasi & Keamanan:** Login Google (Firebase Authentication), sinkronisasi Cloud Firestore lintas perangkat, Mode Tamu lokal, serta Kunci Aplikasi (Biometrik Sidik Jari/FaceID + PIN/Pola).
- **Siap Android (Capacitor):** Status bar adaptif, tombol *Back* Android natural, pengingat tagihan lokal, dan workflow otomatis untuk membangun file `.apk` di GitHub tanpa perlu install Android Studio.

---

## Cara Mendapatkan File APK Android (Tanpa Android Studio)

Proyek ini sudah dilengkapi workflow otomatis di `.github/workflows/android-apk.yml`:

1. Upload / *push* seluruh folder proyek ini ke repository **GitHub** (branch `main`).
2. *(Opsional)* Jika kamu juga men-deploy backend AI (`/api/*`) ke Vercel, masuk ke **Settings → Secrets and variables → Actions → Variables** di repo GitHub-mu, lalu tambahkan variable `VITE_API_BASE_URL` berisi URL web Vercel-mu (contoh: `https://saku-ku.vercel.app`).
3. Buka tab **Actions** di GitHub → pilih **Build Saku Android APK** (atau klik tombol **Run workflow**).
4. Setelah proses selesai (hijau), gulir ke bagian **Artifacts** di halaman tersebut lalu unduh **Saku-Android-Debug-APK**.
5. Ekstrak file `.zip`, pindahkan `app-debug.apk` ke HP Android, lalu install.

---

## Cara Deploy Versi Web / PWA (Gratis)

- **Vercel (Direkomendasikan jika ingin fitur AI aktif):**
  - Hubungkan repo GitHub ke Vercel, isi Environment Variable `GEMINI_API_KEY` dari Google AI Studio (gratis), lalu deploy. Konfigurasi routing sudah siap di `vercel.json`.
- **Cloudflare Pages (Frontend statis / PWA):**
  - Build command: `npm run build`
  - Build output directory: `dist`
  - *(Opsional)* Tambahkan Environment Variable `VITE_API_BASE_URL` yang mengarah ke URL backend Vercel jika ingin fitur AI aktif dari Cloudflare Pages.

---

## Perintah Pengembangan Lokal

```bash
npm install          # Pasang dependensi
npm run dev          # Jalankan server lokal (port 3000)
npm test             # Jalankan unit test
npm run lint         # Cek TypeScript
npm run cap:sync     # Build web + sinkronisasi ke proyek Android Capacitor
```
