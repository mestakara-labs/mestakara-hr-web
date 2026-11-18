# Prompt untuk Tim Backend: RBAC Sub Unit & Penempatan Objek Tunggal

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end (17 November 2026) sebagai kontrak; front end akan menyesuaikan diri dengan kontrak ini.

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR). Ada dua perubahan yang harus dikerjakan:

- **Bagian A:** objek penempatan menjadi satu per penugasan, dan yang dihitung hanya objek jabatan utama. Kerjakan ini lebih dulu.
- **Bagian B:** akses berbasis peran (RBAC) per sub unit.

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola file yang sudah ada: Controller → Request → Service → Resource, Enum di `app/Enums`.
2. Buat rencana kerja dulu dan minta konfirmasi sebelum mengubah file.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Jangan menambah dependency (misalnya spatie/laravel-permission) tanpa persetujuan. Matriks izin cukup ditulis di kode.
5. Bentuk respons tetap `{ success, message, data, errors? }`, dan nama field tetap snake_case.
6. Catat setiap perubahan kontrak API (field baru, field dihapus, kode status) di ringkasan akhir untuk front end.

---

## Bagian A: Satu objek per penugasan, yang dihitung hanya objek jabatan utama

### Latar belakang

Saat ini penugasan (`position_assignments`) boleh punya banyak objek lewat pivot `assignment_placement_objects`. Hal yang sama berlaku pada `transfer_item_placement_objects` dan `activation_item_placement_objects`. Akibatnya upah karyawan harus dibagi rata ke beberapa objek, dan itu membingungkan di Daftar Upah. Keputusan pemilik produk: **satu penugasan satu objek, dan yang dihitung hanya objek jabatan utama**.

### Aturan bisnis

1. **Satu penugasan, paling banyak satu objek.** Ini berlaku untuk semua penugasan, termasuk jabatan rangkap.
2. **Jabatan rangkap boleh punya objek.** Objeknya tetap bisa dibuat, diubah, dan dihapus seperti biasa, tetapi **tidak dihitung** dalam perhitungan maupun pendataan.
3. **Yang dihitung hanya objek jabatan utama.**
   - Jabatan utama = penugasan Definitif. Kalau tidak ada, penugasan dengan Level BRM tertinggi. Ini aturan yang sudah dipakai sekarang.
   - Jadi untuk setiap karyawan dan setiap tanggal, hanya ada **satu objek yang berlaku**, yaitu objek jabatan utamanya pada tanggal itu.
   - Objek yang berlaku ini dipakai di Daftar Upah, Skema Upah, rekap absensi dan lembur, target DW, Dashboard, Analitik, data karyawan (`position.placement_object`), dan export.
4. **Objek harus tersedia di sub unit penugasan itu.** Aturan ini sudah ada dan tetap berlaku.
5. **Master objek tidak berubah.** Satu objek boleh tersedia di beberapa sub unit, misalnya ATV di Gunung Mas dan Malabar.

### Perubahan skema

- `position_assignments`, `transfer_items`, dan `employee_activation_items` ditambah kolom `placement_object_id` (uuid, nullable, FK ke `placement_objects`, `restrictOnDelete`).
- Data dipindah dari pivot ke kolom (lihat migrasi data di bawah). Setelah itu, hapus pivot `assignment_placement_objects`, `transfer_item_placement_objects`, dan `activation_item_placement_objects`.

### Migrasi data lama

- Kalau sebuah baris punya lebih dari satu objek, **pertahankan objek pertama**, diurutkan menurut urutan pivot. Kalau tidak ada urutan yang jelas, gunakan nama objek A–Z.
- Hasilkan laporan untuk Admin SDM: karyawan, penugasan, objek yang dipertahankan, dan objek yang dibuang. Laporan ini supaya mereka bisa memeriksa dan mengoreksi. Bentuknya bisa artisan command yang mencetak CSV, atau tabel log. Pilih yang paling sederhana dan jelaskan.
- Objek pada jabatan rangkap **tidak** dibuang.

### Perubahan API (kontrak untuk front end)

- **Request** (penugasan, mutasi per item, penambahan per item):
  - `placement_object_ids: string[]` diganti `placement_object_id: string | null`;
  - `""` atau `null` berarti tanpa objek. Item mutasi dikirim sebagai teks JSON `items`, jadi `""` perlu ditangani sendiri.
  - Jangan menolak objek pada jabatan rangkap.
- **Resource:**
  - `placement_objects: {id, name}[]` diganti `placement_object: {id, name} | null`. Di Assignment tetap ada `category_name`.
  - `placement_object_names: string[]` diganti `placement_object_name: string | null`. Ini berlaku di transfer `from`/`to`, activation `placement`, dan `PositionResource.employees[]`.
  - Di attendance summary, overtime entry, DW target, wage scheme employee, dan dashboard/analytics, `placement_object` = **objek yang berlaku**, yaitu objek jabatan utama.
  - `AssignmentResource` ditambah `is_primary: boolean`: true kalau penugasan ini jabatan utama karyawan hari ini, dan selalu false untuk penugasan yang tidak aktif. Front end memakainya untuk menandai objek jabatan rangkap sebagai "tidak dihitung".
- **Daftar Upah dan Analitik:** hapus logika "karyawan dengan beberapa objek dibagi rata". Satu karyawan masuk ke tepat satu objek, yaitu objek yang berlaku. Karyawan tanpa objek yang berlaku masuk kelompok "Tanpa Objek".
- **Template dan unggahan Excel absensi/lembur:** kolom objek menjadi satu nilai.

Cari semua pemakaian dengan `grep -rn "placementObjects\|placement_objects" app`. Saat ini ada sekitar 37 file, termasuk Services/Attendance, Services/Payroll, Services/Dashboard, Services/Transfer, dan Services/Activation.

---

## Bagian B: RBAC per sub unit

### Peran

Perluas `App\Enums\UserRole`:

| Nilai | Keterangan |
|---|---|
| `Admin SDM` | Super admin Kantor Induk. Semua akses, semua sub unit. Ini peran yang sudah ada. |
| `Admin Sub Unit` | Terbatas pada **satu** sub unit. |

Tambahkan `users.sub_unit_id` (uuid, nullable, FK ke `sub_units`). Kolom ini wajib diisi untuk `Admin Sub Unit` dan harus null untuk `Admin SDM`. Kantor Induk tidak punya Admin Sub Unit sendiri; Kantor Induk ditangani Admin SDM.

### Matriks kemampuan (abilities)

Tulis di satu tempat, misalnya `App\Support\Abilities` atau enum, lalu pakai di Policy/Gate. Front end hanya membaca daftar ini.

| Ability | Admin SDM | Admin Sub Unit |
|---|---|---|
| `dashboard.lihat`, `analitik.lihat` | ✅ semua | ✅ tersaring ke sub unitnya |
| `karyawan.lihat` | ✅ | ✅ sub unitnya |
| `karyawan.ubah-data-diri` | ✅ | ✅ sub unitnya |
| `karyawan.ubah-data-penting` | ✅ | ❌ |
| `absensi.kelola` (unggah, koreksi) | ✅ | ✅ sub unitnya |
| `lembur.kelola` | ✅ | ✅ sub unitnya |
| `jadwal.kelola`, `regu.kelola` | ✅ | ✅ sub unitnya |
| `periode.kunci` (kunci dan buka kembali periode) | ✅ | ❌ |
| `jabatan-karyawan.kelola` | ✅ | ❌ |
| `mutasi.kelola`, `penambahan.kelola`, `penonaktifan.kelola` | ✅ | ❌ |
| `upah.kelola` (skema upah, daftar upah, kelompok upah, cost center) | ✅ | ❌ |
| `master.lihat` | ✅ | ✅ (hanya baca, untuk pilihan di form) |
| `master.kelola` (bidang, jabatan, sub unit, kategori objek, objek penempatan, pola, shift, hari libur, penanda tangan, pengaturan lembur) | ✅ | ❌ |
| `akun.kelola` | ✅ | ❌ |
| `audit.lihat` | ✅ | ❌ |

**Data penting karyawan** (khusus `karyawan.ubah-data-penting`):

- NIK;
- No. Registrasi;
- status kepegawaian;
- rekening bank;
- semua yang berkaitan dengan upah atau cost center;
- usulan tambahan: tanggal masuk (`hire_date`).

Field lain (alamat, telepon, WhatsApp, email, agama, status nikah, pendidikan, keluarga, foto, dan sebagainya) termasuk data diri.

### Cakupan data untuk Admin Sub Unit

1. **Karyawan sub unit X:** karyawan yang punya **penugasan aktif** (jabatan apa pun, bukan hanya jabatan utama) di sub unit X. Kalau karyawan punya jabatan aktif di beberapa sub unit, semua admin sub unit terkait boleh mengaksesnya.
2. **Data histori** (absensi, lembur, jadwal) mengikuti sub unit **pada tanggal kejadian**, bukan sub unit karyawan saat ini. Contohnya, absensi Oktober di Gunung Mas tetap milik Gunung Mas walaupun karyawannya dimutasi pada November.
3. **Penyaringan dilakukan otomatis di server**, lewat scope atau query service, untuk semua endpoint daftar, detail, rekap, export, dan dashboard. Front end tidak mengirim filter sub unit untuk keperluan keamanan. Filter `sub_unit` dari Admin Sub Unit yang menunjuk sub unit lain diabaikan atau dijawab 403.
4. **Regu dan jadwal** yang dibuat Admin Sub Unit wajib memakai sub unitnya sendiri.

### Absensi dan lembur

- **Unggah:** baris karyawan yang bukan dari sub unit admin (pada tanggal tersebut) **ditolak per baris**, bukan seluruh file. Di pratinjau (`AttendanceImportRow`), baris itu berstatus `"salah"` dengan pesan kolom `"Karyawan bukan dari sub unit Anda"`. Baris lain tetap diproses.
- **Hak ubah:** Admin SDM bisa menyesuaikan data yang dibuat Admin Sub Unit, dan Admin Sub Unit **boleh** mengubahnya lagi (yang terakhir menyimpan yang berlaku).
- **Kunci periode:**
  - saat periode upah `dikunci`, absensi dan lembur tidak bisa diubah oleh siapa pun, termasuk Admin SDM;
  - hanya Admin SDM yang bisa membuka kunci (`periode.kunci`);
  - mekanisme kunci dan buka yang sudah ada (`payroll_periods.locked_at/locked_by`, `lock_history`) tetap dipakai;
  - perubahan pada periode terkunci dijawab 422 dengan pesan yang jelas.
- **Hanya data terakhir, tanpa riwayat perubahan:**
  - hentikan pencatatan `attendance_day_changes`/`attendance_day_change_items` dan `overtime_entry_changes`/`overtime_entry_change_items`, lalu hapus tabelnya lewat migrasi;
  - hapus juga endpoint atau field yang mengembalikan riwayat itu (`AttendanceChangeDetail` di detail absensi karyawan), dan sebutkan endpoint mana di ringkasan;
  - setiap baris `attendance_days` dan `overtime_entries` cukup menyimpan metadata terakhir:
    - `source` (sudah ada);
    - `import_batch_id` (sudah ada di lembur; tambahkan di absensi kalau belum ada);
    - `updated_by`, yang di absensi sudah ada dan di **lembur perlu ditambah**;
    - `updated_at`.
  - Resource mengembalikan `source`, `updated_by` (**nama** user, string, seperti format yang sudah ada di `AttendanceDayDetail`; null kalau belum pernah diubah user), dan `updated_at` (ISO, termasuk jam).
  - Tambahkan keduanya juga di `OvertimeEntryRow` (GET /overtime-entries) dan `EmployeeOvertimeDetail` (lembur di GET /employees/{id}/attendance), karena di sana belum ada.
  - Hapus `changes` dari respons GET /employees/{id}/attendance. Front end sudah tidak memakainya.

### Log audit (selain absensi dan lembur)

- **Tabel `audit_logs`:** `id`, `user_id`, `user_name`, `role`, `sub_unit_id` (sub unit pengguna), `action` (`dibuat` / `diubah` / `dihapus` / `dikunci` / `dibuka` / `login` dan sebagainya), `entity_type`, `entity_id`, `entity_label` (misalnya nama karyawan), `changes` (json: `[{field, old_value, new_value}]`), `ip_address`, `created_at`.
- **Yang dicatat (riwayat lengkap):**
  - karyawan dan data dirinya;
  - penugasan, mutasi, penambahan, penonaktifan;
  - jadwal dan regu;
  - semua master;
  - skema dan daftar upah;
  - kunci dan buka periode;
  - akun pengguna.
- **Yang tidak dicatat:** perubahan per sel absensi dan lembur. Cukup satu entri ringkas per unggahan batch, misalnya "Unggah absensi Oktober 2026: 120 baris diproses, 3 ditolak".
- **Endpoint:** `GET /api/v1/audit-logs?from=YYYY-MM-DD&to=YYYY-MM-DD` (hanya `audit.lihat`).
  - Hasilnya **array biasa** seperti endpoint daftar lain (tanpa paginasi server), urut terbaru di atas; front end menyaring, mencari, dan membagi halaman sendiri.
  - Rentang tanggal wajib diisi dan paling lama 92 hari (422 kalau lebih), supaya hasilnya tidak terlalu besar.
  - Bentuk satu baris: `{ id, user_name, role, sub_unit_name, action, entity_type, entity_id, entity_label, changes: [{field, old_value, new_value}], ip_address, created_at }`.

### Manajemen akun (hanya `akun.kelola`)

- `GET/POST /api/v1/users`, `GET/PUT/DELETE /api/v1/users/{id}`, dan aktif/nonaktif. Pakai pola yang sudah ada di `is_active`/`deactivated_at`.
- Bentuk resource: `{ id, employee: {id, name, nik} | null, nik, name, email, role, sub_unit: {id, name} | null, is_active, last_login_at, created_at }`.
- Payload JSON: `{ employee_id, name, email, nik, role, sub_unit_id ("" untuk Admin SDM), is_active, password ("" saat edit = tidak diubah) }`.
- Akun nonaktif ditolak saat login (403 dengan pesan), dan token yang sudah ada ikut dicabut.
- Field: `employee_id` (wajib, satu karyawan satu akun), `name`, `email`, `nik`, `role`, `sub_unit_id`, `is_active`, dan `password` (saat membuat, atau saat reset).
- Validasi:
  - `Admin Sub Unit` wajib punya `sub_unit_id`;
  - `Admin SDM` tidak punya `sub_unit_id`;
  - Admin SDM terakhir yang aktif tidak boleh dinonaktifkan atau diturunkan perannya.

### Respons login dan `me`

Tambahkan ke `UserResource`:

```json
{
  "role": "Admin Sub Unit",
  "sub_unit": { "id": "…", "name": "Agrowisata Gunung Mas", "afdeling_code": "AFD03" },
  "abilities": ["dashboard.lihat", "karyawan.lihat", "karyawan.ubah-data-diri", "absensi.kelola", "..."]
}
```

- `sub_unit` bernilai `null` untuk Admin SDM.
- Field lama `position` (yang kini berisi nilai peran) tetap ada supaya front end lama tidak rusak.

### Format penolakan

- **Tidak punya ability, atau data di luar sub unitnya:** `403` dengan `message` yang jelas, misalnya "Anda tidak memiliki akses ke data ini". Jangan pakai 404, supaya front end bisa menampilkan halaman "Tidak punya akses".
- **Admin Sub Unit mengubah field data penting:** `422` per field di `errors`, misalnya `{"nik": ["Hanya Admin SDM yang dapat mengubah NIK"]}`. Jangan diabaikan diam-diam.
  - Field yang tidak dikirim, atau dikirim dengan nilai yang sama, tidak dianggap perubahan.
  - Front end tidak mengirim `nik`, `registration_number`, `employment_status`, dan `hire_date` untuk Admin Sub Unit, jadi update parsial harus mempertahankan nilai lama field yang tidak dikirim.

### Test minimal

- Untuk setiap kelompok ability: Admin SDM boleh, Admin Sub Unit ditolak, dan Admin Sub Unit hanya melihat data sub unitnya.
- Karyawan dengan jabatan aktif di dua sub unit terlihat oleh kedua admin.
- Data histori setelah mutasi tetap milik sub unit lama.
- Unggahan campuran: baris sub unit lain ditolak, baris sendiri tetap tersimpan.
- Periode terkunci menolak perubahan, dan hanya Admin SDM yang bisa membuka kunci.
- Perubahan data penting oleh Admin Sub Unit dijawab 422.
- Log audit tercatat untuk perubahan karyawan dan master.
- Bagian A:
  - penugasan rangkap boleh menyimpan objek, tetapi tidak ikut dihitung di Daftar Upah, rekap, dan Analitik;
  - migrasi mempertahankan objek pertama dan menghasilkan laporan;
  - Daftar Upah tidak lagi membagi rata.

### Ringkasan akhir yang diminta

Di akhir pekerjaan, tulis daftar perubahan kontrak API untuk front end:

- endpoint baru, berubah, dan dihapus;
- field baru, berubah, dan dihapus per Resource;
- kode status;
- cara membuat akun Admin Sub Unit di seeder untuk keperluan pengujian. Data uji jangan memakai kata sandi asli.
