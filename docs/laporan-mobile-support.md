# Laporan Web Admin: Fitur Penunjang Aplikasi Mobile (Tahap 1 & 2)

Branch `feat/mobile-support` di repo web; belum di-push. Acuan desain: `design/hr-web-admin.figcraft` (page 04, 05, dan bagian "Baru").
Kontrak backend final: `apps/mestakara-hr/api/docs/laporan-mobile-support.md`.

## 1. Keputusan pemilik (18–20 Nov 2026)

- Seluruh tahap dikerjakan: Tahap 1 (absen mobile) dan Tahap 2 (layanan mandiri).
- Satu akun `users` per karyawan. Akun yang punya `role` bisa masuk web; tanpa `role` hanya bisa memakai aplikasi mobile.
- Admin Sub Unit boleh melihat akun, mereset kata sandi, dan melepas ikatan HP untuk karyawan sub unitnya. Pengecualian: akun yang juga punya akses web hanya bisa dibantu Admin SDM.
- Karyawan Casual **tidak punya saldo cuti**. Mereka tetap boleh mengajukan izin dan cuti; yang dicatat hanya akumulasinya. Karena itu "Saldo Cuti" di mockup diganti "Rekap Izin & Cuti".
- Peta memakai ArcGIS Maps SDK for JavaScript (`@arcgis/core` 5.1.27). Peta dasar ArcGIS dipakai bila `NEXT_PUBLIC_ARCGIS_API_KEY` diisi di `.env.local` (tidak di-commit). Bila kosong, otomatis memakai OpenStreetMap + citra satelit Esri.
- Nilai awal untuk keputusan PRD 9.2 yang masih terbuka; semuanya bisa diubah di halaman Aturan Pengajuan:
  - Layanan mandiri untuk Casual dulu.
  - Pengajuan cuti paling lambat H-3; pencatatan lembur paling lambat H+2.
  - Slip upah tidak disimpan di HP.
  - Atasan belum bisa melihat rekap mood.
  - Curhat berisiko ditangani Admin SDM dalam 2 hari kerja.
  - Curhat dianonimkan setelah 1 tahun.

## 2. Yang dibuat

| Menu | Alamat | Ability | Isi |
|---|---|---|---|
| Lokasi Absen (Pengaturan Jadwal) | `/dashboard/jadwal/lokasi-absen` | `lokasi-absen.kelola` | Daftar, ringkasan, peta; form: tempel koordinat, Lokasi Saya, klik/geser pin, radius cepat, regu pemakai |
| Regu Kerja (tambahan) | form & detail regu | `regu.kelola` | Pilih lokasi absen; kartu Lokasi Absen Mobile (peta + statistik bulan ini) |
| Akun & Perangkat | `/dashboard/akun-mobile`, `/[id]` | `akun-mobile.lihat/bantu/kelola` | Daftar per karyawan + saringan cepat; buat akun (satu & massal, kata sandi tampil sekali + CSV); detail: pengenal, perangkat, token, absen tertunda di HP, riwayat, kemampuan; reset sandi, lepas HP (alasan), cabut token, ubah username, aktif/nonaktif |
| Data Karyawan (tambahan) | tabel & detail | — | Kolom dan tab "Akun Mobile" |
| Absen Bertanda | `/dashboard/absensi-mobile/bertanda` | `absen-bertanda.tinjau` | Saringan periode/tanda/sub unit/regu/tinjauan; Tandai Sudah Ditinjau, Arahkan Koreksi, Koreksi Manual; panel detail berpeta |
| Mood & Curhat | `/dashboard/absensi-mobile/mood` | `mood.lihat` | Ringkasan, grafik mood per hari, mood per regu, daftar curhat; panel tindak lanjut + log akses |
| Verifikasi Pengajuan | `/dashboard/absensi-mobile/pengajuan`, `/[id]` | `pengajuan.verifikasi` | Tab per jenis, verifikasi massal; detail per jenis, alur persetujuan, akumulasi izin & cuti (tanpa saldo), rekap lembur, GPS dinas luar; dialog Verifikasi & Tolak |
| Jenis Izin & Cuti | `/dashboard/layanan-mandiri/jenis-izin-cuti` | `layanan-mandiri.atur` | Tanpa "potong saldo" |
| Rekap Izin & Cuti | `/dashboard/layanan-mandiri/rekap-izin-cuti` | `layanan-mandiri.atur` | Akumulasi per karyawan per tahun + ekspor CSV |
| Aturan Pengajuan | `/dashboard/layanan-mandiri/aturan-pengajuan` | `layanan-mandiri.atur` | Nilai PRD 9.2 di atas |
| Slip Upah di Aplikasi | `/dashboard/upah/slip-mobile` | `layanan-mandiri.atur` | Status terbit/dibuka/diunduh, pratinjau, Terbitkan Slip, kirim ulang notifikasi |
| Dasbor | `/dashboard` | — | Bagian "Absensi Mobile & Kesejahteraan" |

Komponen bersama baru: `components/shared/map` (LocationMap ArcGIS), `PageControls`, `FilterChip`, dan `types/api/paged.ts`.
Setiap fitur memakai pola per fitur yang sudah ada (domain / data / factory / index / presentation) dan punya mock lengkap di `src/lib/mock/mobile/` untuk `AUTH_MOCK=true`.

## 3. Pengujian

- Typecheck (`tsc --noEmit`) dan ESLint bersih. Karena memori PC terbatas, typecheck dijalankan dengan `node --max-old-space-size=4096 --no-opt node_modules/typescript/bin/tsc --noEmit -p .`.
- Mode mock: semua endpoint baru dijawab benar.
- Mode mock, dengan agent-browser: Lokasi Absen lolos (daftar, peta jalan/satelit, form ubah, tempel koordinat, radius cepat, simpan). Data uji sudah dikembalikan.
- Backend asli, 16 endpoint baru dipanggil lewat BFF: semuanya menjawab dengan bentuk yang sesuai.
- Backend asli, dengan agent-browser:
  - Dasbor (bagian mobile), daftar Akun & Perangkat, dan detail akun lolos.
  - Ditemukan dan diperbaiki: `tokens.refresh_expires_at` bisa bernilai null.
- **Belum diuji di browser terhadap backend asli** (memori PC habis, sehingga server API sempat dihentikan otomatis):
  - Absen Bertanda, Mood & Curhat, Verifikasi Pengajuan, halaman Layanan Mandiri, Slip, detail Regu.
  - Tombol aksi akun (reset, lepas HP) sengaja tidak dicoba pada akun demo, supaya tidak mengganggu uji emulator.
  - Di DB lokal halaman-halaman ini masih kosong sampai ada absen atau pengajuan dari aplikasi mobile.

## 4. Data demo (DB lokal, dibuat api-78 lewat `MobileDemoSeeder`)

- Regu "Demo Mobile Regu Petik" (Gunung Mas), shift 07:00–17:00, jadwal 20 Nov – 31 Des 2026.
- Lokasi "Demo Mobile Kebun Blok A" (radius 2000 m, cocok dengan fake GPS emulator).
- Akun `uji.atasan` (atasan 3 orang) dan `uji.casual`. Kata sandinya hanya ada di pesan antar-sesi dan tidak ditulis di repo.
- **Hapus setelah pengujian selesai:** `php artisan db:seed --class=MobileDemoCleanupSeeder --force` (minta ke sesi api).

## 5. Perlu diperhatikan

- `.env.local`: `AUTH_MOCK=false` (backend asli). Isi `NEXT_PUBLIC_ARCGIS_API_KEY` dengan API key ArcGIS Location Platform (gratis sampai kuota) bila ingin memakai peta dasar ArcGIS.
- Branch web juga berisi commit `90ac083`: pekerjaan sebelumnya yang belum pernah di-commit (arsitektur per fitur, RBAC, panel detail).
- Belum ada: unggah lampiran surat tugas dinas luar (menunggu aplikasi mobile & backend), dan push notification.
