# Your Dashboard

Frontend asli Your Dashboard, dibangun sebagai file statis untuk GitHub Pages dengan autentikasi dan penyimpanan Supabase. Build menggunakan satu URL Supabase dan publishable key pada browser. Password dikirim langsung ke Supabase Auth melalui HTTPS. Paket ini berisi kode sumber, migrasi SQL, pengujian RLS, dan workflow manual. GitHub Pages langsung menyajikan aplikasi.

## Konfigurasi dan deploy

1. Buat atau dapatkan akses admin ke organisasi GitHub `yourdashboard` melalui https://github.com/organizations/new, lalu gunakan repositori publik `yourdashboard/yourdashboard.github.io`. Akun GitHub Free dan repositori publik mendukung Pages. Hak admin cukup untuk konfigurasi.
2. Buat proyek Free di https://supabase.com/dashboard/new. Aktifkan email/password dan konfirmasi email. Atur panjang minimal password 12 karakter, Site URL ke `https://yourdashboard.github.io/`, dan allowlist redirect yang sama. Pastikan pengiriman email konfirmasi berfungsi untuk para pengguna. Layanan email bawaan Supabase dapat dibatasi; konfigurasi SMTP yang kamu miliki bila diperlukan.
3. Terapkan `supabase/migrations/20260101000000_dashboard.sql` di proyek Supabase tujuan yang baru. SQL menambah satu tabel dan dua RPC. Verifikasi RLS menggunakan akun berbeda. Jangan gunakan secret atau service-role key di browser maupun repositori.
4. Push seluruh sumber dalam paket ke branch `main`. Pada Settings → Secrets and variables → Actions → Variables, buat `SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY` menggunakan URL proyek dan kunci `sb_publishable_…`. Di Settings → Pages pilih GitHub Actions. Jalankan workflow Deploy Your Dashboard secara manual.
5. Setelah situs aktif, uji pendaftaran, konfirmasi email, login, Tasks, Categories, Finance, Accounts, Transfers, Profile, dan sinkronisasi dua sesi. Uji akun kedua yang tidak memiliki akses ke data akun pertama. Gunakan data uji dan ekspor ulang hasil impor untuk dibandingkan. Aktifkan HTTPS.
6. Halaman berisi meta noindex. robots.txt mengizinkan perayapan agar mesin pencari dapat membaca meta tersebut. Login dan RLS mengatur akses data. GitHub Pages memiliki batasan terkait penggunaan untuk transaksi sensitif. Aplikasi ini mencatat keuangan pribadi dan memakai Supabase untuk login dan data. [Batas GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)

## Migrasi pengguna lama

- Di versi lama, pengguna yang sudah login membuka Profile → Export JSON dan menyimpan file secara privat. Ekspor berisi data dashboard, email, dan revisi. Jangan commit ekspor.
- Pada versi baru, pengguna mendaftar dengan email yang sama, membuat password baru, dan mengonfirmasi email. Login dan buka Profile → Import backup **sebelum melakukan perubahan lain**. Import hanya tersedia pada revisi nol. Pemeriksaan email pada impor membantu memilih file yang benar. JSON adalah salinan privat yang dimasukkan pemilik akun dan bukan bukti identitas bertanda tangan.
- Impor mempertahankan tugas, kategori, transaksi, rekening, transfer dan profil dalam format aslinya. Save atomik menggunakan RLS dan versi. Impor kedua atau percobaan menimpa isi akun ditolak, termasuk bila dua perangkat mengimpor bersamaan.
- Akun dan sesi lama tidak disalin. D1 memakai verifier password yang berbeda dari Supabase Auth. Prosedur ini tidak membaca verifier dan tidak membutuhkan pengumpulan password lama.
- Saat beralih, hentikan editing pada situs lama untuk tiap akun, lakukan ekspor terakhir, lalu bandingkan jumlah tugas/transaksi, saldo, kategori dan profil. Konfirmasi di perangkat kedua. Pertahankan aplikasi dan backup lama sampai seluruh akun yang akan dipindah lolos verifikasi. Setelah migrasi setiap akun, lanjutkan pencatatan pada versi baru agar tidak tercipta dua riwayat.
- Impor melalui ekspor pengguna merupakan jalur yang tersedia dalam paket ini. Migrasi administratif terpusat memerlukan hak ekspor data terfilter dari D1 dan hak admin Supabase untuk pemetaan akun berdasarkan email terverifikasi. Sesi sebelumnya terpisah menurut origin.

## Verifikasi lokal

`npm ci` lalu `npm test`. Uji memakai PostgreSQL dalam memori dengan schema auth sintetis, dua UID, izin anonim, dan konflik revisi. Untuk build, isi variabel lingkungan dari proyek uji Supabase, lalu jalankan `npm run build`. Hasil tersaji di `dist/`. Build produksi dan alur email harus diuji dengan proyek tujuan sebelum cutover.

Source frontend ada di `src/dashboard.js`, template dan CSS asli di `src/index.template.html`, dan integrasi baru ada di `src/backend.js`. Repositori dan ZIP deployment tidak memuat record produksi atau kredensial. Lisensi komponen yang dipakai ada di `licenses/`.
