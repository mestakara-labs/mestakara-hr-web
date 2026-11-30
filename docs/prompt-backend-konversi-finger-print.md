# Prompt untuk Tim Backend: Konversi Finger Print → Daftar Hadir

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun front end web (30 November 2026) dari hasil diskusi dengan sesi backend (api-2e). Semua bagian sudah
> **[dipakai FE]** dalam mode mock (`src/lib/mock/attendance/*`, route handler `src/app/api/fingerprint-conversions/**`,
> `fingerprint-conversion-settings`, `machine-id-mappings/**`).
> Acuan desain: `design/hr-web-admin.figcraft.v2.figcraft` page "06 · Kehadiran", section "Konversi Finger Print → Daftar Hadir";
> generator: `design/hr-web-admin-generator/modules/09-konversi-finger-print.mjs`.

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api`. Fitur baru menu **Kehadiran › Konversi Finger Print**: admin mengunggah
file ekspor mesin finger print, sistem mencocokkan ID mesin ke karyawan, membuat Daftar Hadir (ada scan = K), lalu menerapkannya
ke Daftar Hadir periode & kelompok (sumber data baru `finger_print`).

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada.
2. Buat rencana kerja per bagian dulu dan minta konfirmasi pemilik sebelum mengubah file.
3. Setiap perubahan perilaku harus punya feature test (fixture: file contoh asli dari pemilik, lihat Bagian A).
4. Respons `{ success, message, data, errors? }`, field snake_case, semua isi di dalam `data`. Perubahan masuk Log Audit.
5. Di akhir, tulis ringkasan kontrak final untuk front end web.

## Keputusan pemilik (30 November 2026)

1. Ada scan pada tanggal itu → **K**, termasuk scan tunggal, **tanpa tanda** (flag `single_scan` tidak dikirim).
   Tidak ada scan → **L bila Jadwal Kerja karyawan hari itu libur**, selain itu **kosong** (keputusan 30 Nov 2026, lanjutan).
   L ini ditampilkan di pratinjau DAN ditulis saat apply (source `finger_print`). Aturan tepi (usul backend, dipakai bila
   pemilik tidak keberatan):
   a. "Jadwal L" = baris `schedules` karyawan pada `work_date` dengan `shift_id` NULL, dari **semua jadwal tersimpan** (Draf, Terbit, Terkunci; sama
      dengan ShiftWindow mobile — keputusan pemilik 30 Nov 2026). Proyeksi yang tidak disimpan tidak dihitung.
   b. Tanpa jadwal pada tanggal itu → kosong.
   c. Lebih dari satu baris jadwal di tanggal yang sama → L hanya bila SEMUA barisnya libur.
   d. Scan yang dipindah ke hari sebelumnya (shift malam) tidak dihitung untuk tanggal asalnya (tanggal asal bisa L / kosong).
2. Scan pulang **shift malam** dihitung untuk hari sebelumnya, **tanpa jam batas** (revisi 30 Nov 2026, menggantikan batas
   03.00): bila Jadwal Kerja karyawan pada d-1 memakai shift yang melewati tengah malam, scan pulangnya di tanggal d dihitung
   untuk d-1. Aturan bisa dinyalakan/dimatikan; disimpan dan berlaku sampai diganti (hanya Superadmin).
3. Unggah Absensi Excel dan Finger Print **saling menggantikan**: prioritas sama (1), yang terakhir diterapkan berlaku.
   Data mobile/atasan/manual tidak ditimpa (Konflik). **Revisi 30 Nov 2026:** pada tanggal TANPA scan, kode Unggah Excel
   selain K (I, S, C, DW, L) TIDAK dihapus; K dari Excel di tanggal tanpa scan tetap dihapus (keputusan awal 6).
4. K melebihi batas hari Casual = **peringatan saja** (`k_over_limit`).
5. Admin Sub Unit hanya untuk **karyawan yang dikelola**; Superadmin semua.
6. `machine_id` pemetaan **unik global** (tidak per subunit).
7. Pencocokan otomatis: `machine_id` = `employees.registration_number` **persis** (trim spasi saja, nol di depan tidak dibuang).
   Tidak perlu seed pemetaan awal (VLOOKUP di file DU Casual memakai No mesin = Reg tanpa tabel pengecualian).
8. Rute web: `/dashboard/kehadiran/konversi-finger-print` (+ `/baru` untuk wizard). Sumber `finger_print` tampil sebagai
   "Finger Print" (◆) di Unggah Absensi.

**Masih menunggu keputusan pemilik** (jangan dikunci dulu, pakai bawaan di kurung):

**Sudah diputuskan (30 Nov 2026, lanjutan):** PUT pengaturan **hanya Superadmin** (FE: toggle aktif untuk `master.kelola`,
sama seperti Pengaturan Lembur; selain itu 403); ukuran file maks. **10 MB**.

## Tambahan 30 Nov 2026: kelompok "Semua karyawan"

Tetap & PKWT punya file absen sendiri, jadi TIDAK ikut Konversi Finger Print. Kelompok baru `all` = Casual + Daily Worker
dalam satu konversi.
1. Enum khusus konversi `FingerprintEmployeeGroup`: `casual | daily_worker | all` (bukan case baru di EmployeeCategory),
   disimpan di kolom `employee_category`. POST menerima ketiganya; GET riwayat `employee_category` opsional, boleh `all`
   (= konversi bergrup all).
2. Pencocokan `all`: Tetap / PKWT → `skipped_not_in_category`.
3. Supersede "mencakup" (periode + sub unit sama): `all` menggantikan all/casual/daily_worker; `casual` hanya casual;
   `daily_worker` hanya daily_worker. Untuk tiap karyawan data terakhir yang berlaku. Cancel/reactivate mengikuti `superseded_by`.
4. KPI riwayat dihitung dari `attendance_days` bersumber finger_print (tidak dobel).
5. Ekspor DUA file: `GET /{id}/export?employee_category=casual|daily_worker`, WAJIB untuk konversi `all` (selain itu 422);
   boleh kosong untuk konversi satu kategori. [dipakai FE: dua tombol "Unduh Excel Casual" / "Unduh Excel Daily Worker"]
6. `k_over_limit` hanya Casual ber-skema terbatas. Tidak ada perubahan Unggah Absensi.
7. Respons: `apply_result.superseded_conversions: [{id, file_name}]` dan cancel-apply `reactivated_conversions: [{id, file_name}]`
   (semua; field tunggal `superseded` / `reactivated` tetap ada). [dipakai FE]

## A. Format file mesin (hasil analisis file contoh)

- File: `07Ringkasan - Absen Mesin Finger Print.xlsx` (contoh dari pemilik). Satu sheet ("Catatan"); A1 = "Daftar Catatan",
  A2 = "Periode: dd/mm/yyyy ~ dd/mm/yyyy", AE2 = "Dicetak", A3 = "No", B3 = "Nama", baris 3 = tanggal, baris 4 = nama hari,
  data mulai baris 5. Sel berisi 1–3 jam "HH:MM" dipisah baris baru. Nama terpotong 15 huruf.
- Rentang file boleh sebagian bulan; harus berada di dalam 1 bulan = `period`, selain itu `period_mismatch`. Tanggal di luar
  rentang file TIDAK disentuh.
- Pembaca mencoba Xlsx → Xls → Html → Csv berurutan (jangan hanya `IOFactory::identify`, gagal pada path berkoma).
  Lebih dari 1 sheet / pengenal tidak cocok → `file_not_recognized`.
- File contoh pemilik berisi nama karyawan asli: JANGAN disalin ke repo. Fixture tes dibuat sintetis dengan tata letak yang sama.

## B. Kontrak API (semua di grup `can:absensi.kelola`; rute statis sebelum `/{id}`)

### B1. Pengaturan aturan konversi
- `GET /fingerprint-conversion-settings` (can:absensi.kelola) → `{ night_shift_carry_over: bool, updated_by: {id,name}|null, updated_at }`
- `PUT /fingerprint-conversion-settings` (can:master.kelola = Superadmin) `{ night_shift_carry_over }` → objek yang sama. Log Audit `pengaturan-finger-print`.
  `carry_over_until` DIHAPUS dari kontrak.
- Pratinjau & draf memakai pengaturan SAAT INI; saat apply nilainya disalin ke konversi (`rules_snapshot`).
- Aturan geser (keputusan 2): bila Jadwal Kerja d-1 (semua jadwal tersimpan, sama dengan mobile) memakai shift yang melewati tengah malam, scan pulang
  di tanggal d dihitung untuk d-1 (`carried_scans` di sel d-1) dan tidak membuat K di d. Backend mohon mengusulkan aturan
  rinci (usulan backend, memakai ulang ShiftWindow absen mobile) — scan s di d pindah ke d-1 bila SEMUA terpenuhi:
  1. jadwal d-1 memakai shift lintas tengah malam (beberapa baris: pakai planned_end PALING AKHIR; tanpa baris lintas → tidak digeser);
  2. s ≤ planned_end(d-1) + `checkout_window_after_minutes`;
  3. s < planned_start(d) − `checkin_window_before_minutes` (beberapa baris d: jendela masuk paling awal; d libur/tanpa jadwal → terpenuhi).
  Per scan (scan ganda ikut pindah). Scan pindahan membuat d-1 "ada scan" → K. d-1 di luar rentang file/periode → dibuang
  (`dropped_scans`). Setelah digeser, d tanpa scan memakai aturan tanpa scan (a)→(b)→(c).
- Peringatan: scan ≤ 06.00 di d tanpa jadwal shift malam d-1 → flag `night_scan_no_schedule` (tetap K, tidak mengubah kode) +
  `summary.night_scan_no_schedule` (jumlah sel, selalu dikirim, 0 bila tidak ada) [dipakai FE: warna kuning "K?", saringan "Scan dini hari tanpa jadwal"].
- Diputuskan pemilik: jadwal yang dipakai (shift malam & L dari jadwal) = semua jadwal tersimpan, sama dengan mobile.

### B2. Konversi
- `POST /fingerprint-conversions` multipart: `file` (maks. 10 MB), `period` (YYYY-MM), `employee_category` (casual|daily_worker),
  `sub_unit_id?`, `replace_conversion_id?` → 201 `FingerprintConversion` (status draft).
  `replace_conversion_id` hanya menghapus draf dengan period + category sama dalam jangkauan admin (file asli ikut dihapus),
  selain itu 422 `invalid_replace`.
- Galat 422 khusus: `{ success:false, message, data:null, errors:{ file:[pesan] }, code, file_period? }`,
  `code` = `file_not_recognized` | `period_mismatch` (+ `file_period` "YYYY-MM") | `period_locked` | `invalid_replace`.
- `GET /fingerprint-conversions?period=&employee_category=&page=` → `data: { kpi, items: FingerprintConversion[], meta: {page, per_page, total} }`.
  `kpi = { conversions, applied, drafts, employees_filled, active_employees, mobile_only, k_days, needs_action, unknown_ids, name_mismatches }`.
- `GET /fingerprint-conversions/{id}` → `FingerprintConversion` + `raw_preview` (5 tanggal pertama) + `apply_result`.
- `FingerprintConversion` = `{ id, status: draft|applied|superseded, needs_action, action_count, file_name, file_size, period,
  employee_category, sub_unit: {id,name}|null, file_period_start, file_period_end, printed_at, period_matches, machine_id_count,
  ids_with_scan, total_scans, employees_filled|null, k_days|null, uploaded_by: {id,name}|null, created_at, applied_at, applied_by }`.
  `raw_preview = [{ machine_id, machine_name, days: [["06:52","14:07"], [], ...] }]`.

### B3. Pencocokan (langkah 2)
- `GET /fingerprint-conversions/{id}/matches` → `data: { summary, rows }` (semua ID, tanpa paging).
  `rows = [{ machine_id, machine_name, employee: MatchEmployee|null, scan_days, result }]`,
  `result` = `auto_registration` | `saved_mapping` (pemetaan menang atas No. Reg) | `name_mismatch` | `unknown` | `ignored` |
  `skipped_no_scan` | `skipped_not_in_category` | `skipped_out_of_scope` (di luar karyawan dikelola).
  `MatchEmployee = { id, name, registration_number, employment_status (label), sub_unit_name, position_name }`.
  `summary = { auto_count, saved_mapping_count, name_mismatch_count, unknown_count, ignored_count, skipped_no_scan_count,
  skipped_not_in_category_count, skipped_out_of_scope_count, without_fingerprint: { with_mobile, without_data } }`.
  Nama terpotong 15 huruf tidak dianggap berbeda.
- `GET /fingerprint-conversions/{id}/suggestions?machine_id=&search=` → `[{ employee: MatchEmployee, similarity: 0–100 }]`
  (karyawan aktif dalam jangkauan admin; tanpa `search` = nama mirip).

### B4. Pemetaan ID Mesin
- `GET /machine-id-mappings?filter=manual|auto|all&search=&page=` → `data: { counts: {manual, auto, all}, items, meta }`.
  Item: `{ id|null (baris auto), machine_id, machine_name, employee|null, match_method: manual_picked|manual_name_confirmed|ignored|null,
  created_by, created_at, origin_conversion: {id, label}|null }`.
- `POST /machine-id-mappings/bulk` `{ conversion_id, items: [{ machine_id, machine_name, employee_id|null, match_method }] }` → item tersimpan.
- `PUT /machine-id-mappings/{id}` `{ employee_id|null, match_method }` (abaikan = null + `ignored`).
- `DELETE /machine-id-mappings/{id}` = lepas pasangan / "Pakai Lagi" ID yang diabaikan.
- `GET /machine-id-mappings/{id}/history` → `{ mapping, used_count, entries: [{ id, action: created|changed|ignored|released, description, origin: {id, label}|null, actor, created_at }] (terbaru dulu) }`.
- `GET /machine-id-mappings/employee-options?machine_name=&search=` → bentuk sama dengan suggestions.
- Log Audit `pemetaan-id-mesin`. Perubahan hanya berlaku untuk konversi berikutnya.

### B5. Pratinjau (langkah 3), dihitung on-the-fly
- `GET /fingerprint-conversions/{id}/preview?search=&sub_unit_id=&flag=conflict|from_mobile|carried_over|night_scan_no_schedule&page=&per_page=`
  → `data: { summary, dates: ["YYYY-MM-DD"...], rows, meta }`.
  `rows = [{ employee: MatchEmployee + { cost_center_code, cost_center_description }, machine_id,
  cells: [{ date, code: "K"|kode yang sudah ada|null, flag: from_mobile|conflict|carried_over|night_scan_no_schedule|null, scans[], carried_scans[], source }],
  totals: { k, l, i_s } }]`. `source` = finger_print (K dari scan, atau L dari Jadwal Kerja pada hari tanpa scan) | import_excel | mobile | supervisor | manual | null (= kosong).
  `summary = { employees_filled, auto_count, confirmed_count, without_fingerprint, k_days, carried_over_scans, dropped_scans, conflict_count, k_over_limit, l_days_from_schedule, night_scan_no_schedule }`.

### B6. Terapkan & batalkan
- `POST /fingerprint-conversions/{id}/apply` → `ApplyResult = { employees_filled, active_employees, k_days, kept_days, conflict_count,
  unknown_id_count, without_data_count, superseded: {id, file_name}|null, applied_at, applied_by }`. Periode dikunci → 422 `period_locked`
  sebelum ada yang ditulis. Konflik/mobile/manual dilewati & dilaporkan.
  Penulisan lewat `AttendanceDayService::writeMany`, `AttendanceSource::FingerPrint = 'finger_print'` prioritas 1. Per karyawan
  tercocokkan, dalam rentang file: ada scan → K; tanpa scan → (1) hari import_excel berkode selain K dibiarkan, (2) selain itu
  Jadwal Kerja libur → L, (3) selain itu kosongkan hari import_excel (K) / finger_print. Konversi applied lama
  (period + category + sub_unit sama) → superseded.
- `POST /fingerprint-conversions/{id}/cancel-apply` → `{ restored_days, skipped_days, reactivated: {id, file_name}|null }`.
  Memulihkan hari yang masih bersumber konversi ini (`fingerprint_conversion_days.previous_values`); konversi → draft; konversi yang
  tadinya digantikan kembali applied (`reactivated`).
- Log Audit `konversi-finger-print` (diterapkan / dibatalkan).

### B7. Unduhan
- `GET /fingerprint-conversions/{id}/export` → Excel memakai pola `AttendanceListTemplateWorkbook` (template Daftar Hadir sekarang), supaya bisa diunggah ulang lewat Unggah Absensi. FE tidak bergantung pada urutan kolom.
- `GET /fingerprint-conversions/{id}/original-file` → file asli.
- `GET /fingerprint-conversions/sample-file` → contoh file "Daftar Catatan" SINTETIS (tata letak sama, ID & nama palsu).

## C. Usulan tabel (keputusan backend)

`fingerprint_conversions`, `fingerprint_conversion_scans` (diisi sekali saat unggah), `fingerprint_conversion_days`
(`previous_values` untuk cancel), `machine_id_mappings` (unique `machine_id`) + riwayatnya, `fingerprint_conversion_settings`,
kolom `attendance_days.fingerprint_conversion_id` (nullable FK).
