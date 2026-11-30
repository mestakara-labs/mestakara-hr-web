# Prompt untuk Tim Backend: Karyawan Dikelola, Akun Role, Unggah Lembur Tetap & PKWT, Jenis Upah

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end web (29 November 2026) sebagai **DRAF** kontrak. Bagian yang sudah dipakai front end diberi tanda
> **[dipakai FE]**. Front end akan menyesuaikan diri dengan kontrak akhir yang benar-benar dibuat backend.
> Acuan desain: `design/hr-web-admin.figcraft.v2.figcraft` (page "10 · Pengaturan Sistem", "06 · Kehadiran", "08 · Upah"),
> generator Manajemen Role: `design/hr-web-admin-generator/modules/08-pengaturan-sistem.mjs`.
> Lanjutan dari `docs/prompt-backend-desain-v2.md`.

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR). Desain web admin direvisi (29 November 2026):
Admin Sub Unit kini mengelola **daftar karyawan** pilihan (bukan seluruh subunit), akun role memakai kredensial akun mobile
karyawan, Unggah Lembur punya kelompok baru Karyawan Tetap & PKWT, dan jenis upah "Flat Bulanan" diganti "Bulanan".

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada.
2. Buat rencana kerja per bagian dulu dan minta konfirmasi pemilik sebelum mengubah file.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Respons tetap `{ success, message, data, errors? }`, field snake_case. Perubahan oleh admin masuk audit log.
5. Di akhir, tulis ringkasan kontrak API final (field, kode status, kode error) untuk front end web.

## Keputusan pemilik (29 November 2026)

- Admin Sub Unit hanya melihat & mengelola **karyawan yang dikelola**, di web DAN di aplikasi mobile.
- Karyawan baru di subunit **tidak** otomatis masuk daftar; harus dicentang manual.
- Karyawan yang **dinonaktifkan** otomatis keluar dari semua daftar. Karyawan yang **dimutasi** tetap di daftar.
- Akun role hanya boleh dibuat untuk karyawan yang **sudah punya akun mobile**; kata sandinya sama dengan akun mobile.
- Lembur DW tetap **hanya milik Karyawan Casual** (teks desain "khusus Daily Worker" keliru).
- Jenis upah: Tetap & PKWT = Bulanan; Casual = Harian atau Bulanan; Daily Worker = Harian.
- **Ditunda** sampai pemilik mendapat datanya: skema upah Tetap & PKWT (komponen gajinya berbeda dari Casual & DW) dan
  Tetap & PKWT di Daftar Upah. JANGAN dikerjakan dulu.

## Urutan prioritas

1. **A** dan **B** (Manajemen Role) — dikerjakan front end lebih dulu.
2. **C** cakupan data Admin Sub Unit.
3. **D** Unggah Lembur Tetap & PKWT.
4. **E** jenis upah "Bulanan" dan ekspor Daftar Upah multi-status.

---

## Status

- **A & B selesai di backend** (branch `feat/role-dikelola`, 713c6e6, af9f42b) **[dipakai FE]**. Keputusan tambahan pemilik:
  - `DELETE /admin-accounts/{id}` = **cabut peran** (role, subunit, daftar dikelola dikosongkan; token web dicabut;
    akun mobile tetap). Akun awal tanpa karyawan tetap dihapus barisnya.
  - Aktif / nonaktif akun role memengaruhi web DAN mobile (baris `users` yang sama).
  - Akun Admin Sub Unit lama tidak diisi otomatis (`managed_employees.total = 0` sampai Superadmin menyimpan).
  - Cakupan C: karyawan di daftar terlihat di semua tanggal (tanpa cek penugasan per tanggal).
- **C, D, E selesai di backend** (kontrak final: `apps/mestakara-hr/api/docs/laporan-desain-v2.md` Bagian P, 9a358b7)
  **[dipakai FE]**. Catatan final: filter sub unit tidak lagi 403, hanya menyaring di dalam karyawan dikelola; regu, jadwal,
  lokasi absen, riwayat batch tetap per sub unit akun; `/attendance-summaries` tetap casual|daily_worker; ekspor memakai
  `employment_statuses[]` (dikirim bersama `employee_category` aman).
- **D1 selesai di backend** (79923bd): template Lembur Reguler Tetap & PKWT memakai NIK, bukan No. Registrasi
  **[dipakai FE]**. Tambahan 30 November 2026 selesai (48d86dc): peringatan "belum berkode di daftar hadir"
  dihapus untuk lembur Tetap & PKWT (peringatan L & batas jam tetap). Backend feat/phase-1 sudah di-push.

## A. Karyawan yang dikelola (relasi akun Admin Sub Unit ↔ karyawan)

Tabel relasi baru (mis. `admin_account_managed_employees`: `user_id`, `employee_id`, timestamps, unik per pasangan).
Hanya untuk akun peran **Admin Sub Unit**. Superadmin tidak punya daftar (mengelola semua).

### A1. Pilihan karyawan — `GET /admin-accounts/employee-options` (Superadmin)

Semua karyawan **aktif** (tanpa halaman; FE menyaring, mengurutkan, dan menghalamankan sendiri).

```json
{
  "items": [
    {
      "employee": { "...": "EmployeeIdentity (Bagian A prompt desain v2)" },
      "email": "dedi.k@agrowisata.test",
      "brm_level": "BRM 3",
      "has_mobile_account": true,
      "admin_account_id": null
    }
  ]
}
```

- `employee` = bentuk seragam `EmployeeIdentity` (id, name, photo_url, nik, registration_number, employment_status,
  position_title, division_name, sub_unit {id,name}, placement_object_name, work_group_name) per hari ini.
- `email`: email karyawan / akun mobilenya, `null` kalau kosong (tampil di field Email read-only). **[diminta FE 29 Nov, belum ada]**
- `brm_level`: teks level BRM jabatan saat ini, `null` kalau tidak ada.
- `has_mobile_account`: `true` kalau karyawan punya akun mobile aktif (syarat dibuatkan akun role).
- `admin_account_id`: id akun role milik karyawan ini, `null` kalau belum punya (satu karyawan maksimal satu akun role).

Dipakai FE untuk pilihan Karyawan di Tambah Akun dan untuk tabel checklist Karyawan yang Dikelola.

### A2. Baca daftar — `GET /admin-accounts/{id}/managed-employees` (Superadmin)

```json
{ "employee_ids": ["uuid", "uuid"] }
```

Superadmin → 422 `"Superadmin mengelola semua karyawan."`.

### A3. Simpan daftar — `PUT /admin-accounts/{id}/managed-employees` (Superadmin)

Body `{ "employee_ids": ["uuid", ...] }` → mengganti seluruh daftar, respons = `UserAccountResource` (A4).

Validasi (422, `errors.employee_ids`):
- minimal 1 karyawan: `"Pilih minimal satu karyawan yang dikelola."`;
- setiap id harus karyawan aktif: `"Hanya karyawan aktif yang bisa dikelola."`;
- akun Superadmin → 422 seperti A2.

### A4. Tambahan di `UserAccountResource` (`GET /admin-accounts`, `GET /admin-accounts/{id}`)

```json
"managed_employees": { "total": 50, "in_sub_unit": 48, "other_sub_units": 2 }
```

- `null` untuk Superadmin.
- `in_sub_unit` = karyawan dikelola yang subunitnya saat ini = subunit akun; `other_sub_units` = sisanya.

### A5. Karyawan dinonaktifkan

Saat karyawan dinonaktifkan (penonaktifan / termination aktif), hapus dari semua daftar dikelola. Karyawan yang dimutasi
tetap di daftar. Karyawan aktif baru TIDAK ditambahkan otomatis.

---

## B. Akun role memakai kredensial akun mobile karyawan

### B1. `POST /admin-accounts`

Body baru:

```json
{
  "employee_id": "uuid",
  "role": "Admin Sub Unit",
  "sub_unit_id": "uuid",
  "managed_employee_ids": ["uuid", "..."]
}
```

- `name`, `email`, `password` **dihapus** dari body. Nama & email akun = data karyawan / akun mobilenya.
- `employee_id` wajib. Karyawan tanpa akun mobile → 422 `errors.employee_id`:
  `"Karyawan belum punya akun mobile. Buat dulu di menu Akun & Perangkat."`. Karyawan yang sudah punya akun role → 422.
- `role = "Superadmin"`: `sub_unit_id` & `managed_employee_ids` diabaikan (null / kosong).
- `role = "Admin Sub Unit"`: `sub_unit_id` wajib, `managed_employee_ids` wajib minimal 1 (aturan A3).
  FE mengirim centang bawaan = semua karyawan aktif di subunit terpilih (boleh diubah admin).

### B2. `PUT /admin-accounts/{id}`

Body `{ "role", "sub_unit_id" }` (karyawan tidak bisa diganti; `name`, `email`, `password` dihapus).

- Mengganti subunit **tidak** mengubah daftar karyawan dikelola.
- Admin Sub Unit → Superadmin: daftar dikelola dihapus.
- Superadmin → Admin Sub Unit: daftar diisi bawaan = semua karyawan aktif di subunit baru.

### B3. Login web

Akun role tidak punya kata sandi sendiri. Login web memakai pengenal & kata sandi **akun mobile** karyawan tersebut
(ubah kata sandi lewat menu Akun & Perangkat). Akun mobile nonaktif → login web juga ditolak. Jelaskan di kontrak final
pengenal apa saja yang diterima `POST /login` (NIK / email / username).

---

## C. Cakupan data Admin Sub Unit = daftar karyawan dikelola

Semua endpoint yang sekarang memfilter Admin Sub Unit per subunit (middleware `sub-unit`) kini memfilter per **daftar
karyawan dikelola**: data karyawan, absensi & rekap daftar hadir, absen bertanda, mood, approval izin/cuti & lembur, rekap
lembur, unggah absensi/lembur, upah. Termasuk API mobile untuk admin: daftar & "absenkan" karyawan hanya untuk karyawan dikelola.

- Data yang tidak menyangkut karyawan tertentu (mis. lokasi absen, regu) tetap mengikuti aturan yang ada; sebutkan di kontrak final
  endpoint mana yang berubah.
- Akses ke karyawan di luar daftar → 403 seperti akses lintas subunit sekarang.

---

## D. Unggah Lembur: kelompok Karyawan Tetap & PKWT

Nilai baru `employee_category = "permanent_pkwt"` (Karyawan Tetap + Karyawan PKWT) di endpoint yang sudah memakai
`employee_category`: `/attendance-imports` (status, preview, impor, riwayat, unduh template), `/overtime-entries`, dan
ringkasan biaya lembur.

- Hanya jenis `lembur_reguler`. Jenis lain (`daftar_hadir`, `lembur_dw`) dengan kategori ini → 422.
- Template Excel terpisah "Lembur Reguler Karyawan Tetap & PKWT" (susunan kolom sama dengan Lembur Reguler,
  **kecuali kolom identitas: "No. Registrasi" diganti "NIK"** — lihat D1).
- Baris lembur menyertakan `employee.employment_status` (FE menampilkan "20080211 · Tetap").
- Biaya lembur Tetap & PKWT bergantung pada skema upahnya yang **ditunda**: kirim nilai biaya `null` (FE menampilkan "-")
  sampai skema itu ada.

### D1. Template Tetap & PKWT memakai NIK, bukan No. Registrasi (permintaan pemilik, 29 November 2026) — **BARU**

Berlaku hanya untuk `employee_category=permanent_pkwt` (Lembur Reguler). Casual & Daily Worker tidak berubah.

- **Unduh template** (`GET /attendance-imports/template?type=lembur_reguler&employee_category=permanent_pkwt`):
  kolom "No. Registrasi" diganti **"NIK"** dan diisi NIK karyawan (sel teks, supaya nol di depan tidak hilang).
  Kolom lain & urutannya tetap.
- **Periksa / simpan unggahan** (`preview` & `import`): baris dicocokkan ke karyawan Tetap / PKWT lewat **NIK**.
  NIK kosong / tidak ditemukan / bukan karyawan Tetap & PKWT → error per baris dengan `column: "NIK"`
  (label kolom, seragam dengan error lain seperti "No. Registrasi"; mis. "NIK tidak ditemukan"). Setiap baris hasil periksa menyertakan **`nik`** (selain `registration_number`)
  — FE menampilkan kolom "NIK" di pratinjau unggahan Tetap & PKWT.
- **Daftar lembur** (`GET /overtime-entries?employee_category=permanent_pkwt`): `employee` menyertakan **`nik`**
  (FE menampilkan "NIK · Tetap" di bawah nama untuk Karyawan Tetap & PKWT). Boleh dikirim juga untuk kategori lain.
- **Pilihan karyawan Tambah Lembur** (`GET /attendance-summaries?employee_category=permanent_pkwt`): diterima untuk
  kategori ini (jumlah kode nol, `blank_days` 0, tanpa peringatan hari kosong); setiap item menyertakan **`nik`**
  (FE menampilkan NIK sebagai keterangan pilihan).
- **Tanpa peringatan daftar hadir** (keputusan pemilik, 30 November 2026): baris lembur Karyawan Tetap & PKWT TIDAK
  mendapat peringatan "Tanggal ini belum berkode di daftar hadir" (di `overtime-entries`, preview/impor, dan tempat lain
  yang memakainya), karena Tetap & PKWT tidak punya daftar hadir di aplikasi ini. Casual & Daily Worker tidak berubah.

---

## E. Jenis upah "Bulanan" dan ekspor Daftar Upah multi-status

### E1. Ganti nama jenis upah

`wage_type` `"Flat Bulanan"` → `"Bulanan"` (migrasi data lama + validasi + template impor skema). Aturan perhitungannya
tidak berubah (Gaji Pokok penuh, prorata). Nilai lama di file impor boleh tetap diterima sebagai alias.

### E2. Ekspor Daftar Upah — beberapa status sekaligus

Endpoint ekspor Daftar Upah menerima `employment_statuses[]` (mis. `["Karyawan Casual","Karyawan Daily Worker"]`)
menggantikan `employee_category` tunggal. Hanya status yang dikirim yang diekspor.

- Untuk sekarang yang valid hanya Karyawan Casual & Karyawan Daily Worker (Tetap & PKWT ditunda).
- Dokumen yang memuat Lembur DW (`spkl_dw`, `spkl_all`) hanya berisi karyawan Casual.
- Sebutkan nama file hasil ekspor bila lebih dari satu status.
