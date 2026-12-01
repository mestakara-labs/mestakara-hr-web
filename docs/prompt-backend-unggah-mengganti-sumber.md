# Prompt untuk Tim Backend: Data Terakhir yang Berlaku — Unggah, Finger Print, Mobile, Manual (data lama jadi Referensi)

> **Revisi 1 Desember 2026 (sore):** pemilik memutuskan **yang berlaku data TERAKHIR dari metode apa pun**.
> `AttendanceSource::priority()` tidak dipakai lagi. Lihat bagian **F** (baru) dan **E** (diubah).

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end web (1 Desember 2026). Semua isian di dokumen ini **[dipakai FE]**: front end sudah
> membacanya. Selama backend belum mengirimnya, tampilan tetap jalan (isian baru dianggap kosong / 0).

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR).

## Latar belakang & keputusan pemilik (1 Desember 2026)

Sekarang unggah file Excel (Kehadiran › Unggah Absensi / Unggah Lembur) **tidak menimpa** data yang prioritasnya
lebih tinggi (`AttendanceSource::priority()`: manual > mobile = supervisor > import_excel = finger_print). Tanggal
seperti itu dicatat sebagai konflik (`attendance_import_conflicts`), dan baris lembur yang tumpang tindih dengan lembur
manual / mobile jenis sama ditolak (`OvertimeImportChecker`).

Keputusan pemilik:

1. **Isi file unggahan MENGGANTI data dari sumber apa pun** (Konversi Finger Print, aplikasi mobile, absen oleh
   atasan, koreksi manual, pengajuan, rekomendasi, Excel lama) untuk karyawan yang ada di file.
2. **Sel tanggal yang kosong di file ikut mengosongkan** tanggal itu (kosong = tidak masuk), walaupun sebelumnya terisi
   dari mobile / manual / finger print.
3. **Data lama yang diganti TIDAK dihapus**: disimpan sebagai **referensi** supaya admin bisa membandingkan. Referensi
   tidak dihitung di rekap, upah, target DW, batas jam lembur, maupun template.
4. **Tidak ada pilihan "lewati / pertahankan"** data manual, finger print, mobile, dll. saat unggah. Unggahan selalu
   mengganti.
5. Berlaku untuk **semua** jenis unggahan: Daftar Hadir, Lembur Reguler (termasuk Karyawan Tetap & PKWT), dan Lembur DW,
   dengan prinsip yang sama.
6. **Tidak ada lagi prioritas sumber.** Yang berlaku adalah **data terakhir** dari metode apa pun: unggah Excel,
   Konversi Finger Print, absen aplikasi mobile / atasan, pengajuan yang disetujui, koreksi manual. Setiap data yang
   diganti data dari sumber lain disimpan sebagai referensi (bagian D, F).

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada.
2. Buat rencana kerja dulu dan minta konfirmasi pemilik sebelum mengubah file.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Respons tetap `{ success, message, data, errors? }`, field snake_case.
5. Di akhir, tulis ringkasan kontrak API final untuk front end web.

## A. Daftar Hadir — `POST /attendance-imports/preview` & `POST /attendance-imports` (`type=daftar_hadir`)

Untuk **setiap karyawan yang ada di file** (baris tidak salah, bukan `outside_sub_unit`), pada **setiap tanggal
periode** saat karyawan aktif dan dapat diakses akun itu:

- Isi file (kode, atau `null` kalau sel kosong) ditulis dengan sumber `import_excel` **tanpa memeriksa prioritas**
  sumber yang tersimpan. `AttendanceWriteOutcome::Conflict` tidak lagi terjadi saat unggah.
- Kalau kode tersimpan **sama** dengan isi file: biarkan apa adanya (sumber tetap, dihitung `unchanged`, bukan
  penggantian).
- Kalau kode tersimpan **berbeda** dan sumbernya **bukan `import_excel`** (finger_print, mobile, supervisor, manual):
  simpan data lama sebagai **referensi** (lihat bagian D), lalu tulis isi file.
- Excel lama yang diganti Excel baru: tidak perlu referensi (batch lama sudah berstatus "diganti").
- Data mentah aplikasi mobile (`attendance_events`, foto, GPS) dan hasil Konversi Finger Print **tidak dihapus**.

Karyawan yang **tidak ada di file**: perilaku sekarang **tidak berubah**.

## B. Lembur Reguler & Lembur DW — `POST /attendance-imports/preview` & `POST /attendance-imports`

Untuk **setiap karyawan yang ada di file**, semua lembur **jenis itu** pada periode itu dari **sumber apa pun** diganti
baris file:

- `import_excel` (dan untuk Lembur DW juga `rekomendasi_sistem`): dihapus seperti sekarang.
- `mobile` & `manual`: **tidak dihapus**, tetapi ditandai diganti (mis. `replaced_by_import_batch_id`, `replaced_at`)
  dan sejak itu dikeluarkan dari semua hitungan: rekap, upah, target vs upah lembur DW, batas jam per hari / minggu,
  template, dan daftar `GET /overtime-entries`. Pengajuan lembur mobile (`self_service_requests`) tidak berubah status.
- Baris file yang **sama persis** (tanggal, jam mulai & selesai) dengan lembur manual / mobile tersimpan: lembur
  tersimpan tetap berlaku (bukan penggantian), seperti perilaku "dilewati" sekarang.
- Tumpang tindih baris file dengan lembur **jenis sama** dari manual / mobile **tidak lagi salah** (lembur tersimpan itu
  akan diganti). Tumpang tindih dengan lembur **jenis lain** tetap salah, karena jenis lain tidak ikut diganti.

Karyawan yang **tidak ada di file**: perilaku sekarang **tidak berubah** (Excel / rekomendasi kategori itu dihapus;
manual & mobile tetap berlaku).

## C. Isian respons yang berubah

### C1. Pratinjau — `POST /attendance-imports/preview`

```jsonc
{
  "summary": {
    "total_rows": 120, "invalid": 0, "warnings": 3,
    "replacements": 14,            // BARU: jumlah data sumber lain yang akan diganti (pengganti "conflicts")
    "will_create": 12, "will_update": 340, "will_delete": 3, "unchanged": 6
  },
  "rows": [
    {
      "row": 12, "employee_id": "...", "registration_number": "4157", "name": "...",
      "status": "benar", "errors": [], "warnings": [], "outside_sub_unit": false,
      "replacements": [            // BARU (pengganti "conflicts")
        // Daftar hadir: satu tanggal yang kodenya berbeda
        { "date": "2026-10-05", "current_source": "mobile", "current_value": "K", "file_value": null },
        // Lembur: satu baris lembur tersimpan yang diganti; current_value = "HH:MM–HH:MM", file_value selalu null
        { "date": "2026-10-12", "current_source": "manual", "current_value": "17:00–19:00", "file_value": null }
      ]
    }
  ]
}
```

- `current_source`: `finger_print` | `mobile` | `supervisor` | `manual` (lembur: `mobile` | `manual`).
  Jangan masukkan penggantian Excel → Excel atau rekomendasi → Excel.
- `conflicts` di baris & `summary.conflicts` **dihapus** (FE tidak membacanya lagi).
- Status baris karena penggantian tetap `benar` (penggantian bukan peringatan).

### C2. Simpan & status — `POST /attendance-imports`, `GET /attendance-imports?period=`

Batch (`active_batch`, `batches[]`): `conflict_count` diganti **`replaced_count`** = jumlah data sumber lain yang diganti
unggahan itu (tanggal daftar hadir / baris lembur). `summary` hasil simpan: `conflicts` diganti `replaced`.
Tabel `attendance_import_conflicts` tidak diisi lagi (boleh dimigrasikan / dihapus, putuskan bersama pemilik).
Log audit unggahan: ganti `konflik` dengan `diganti`.

### C3. Rekap — `GET /attendance-summaries?period=`

Per karyawan: `conflict_count` diganti **`replaced_count`** = jumlah tanggal periode itu yang punya referensi (bagian D).

### C4. Detail absensi karyawan — `GET /employees/{id}/attendance?period=`

```jsonc
{
  "days": [
    {
      "date": "2026-10-05", "status_code": null, "source": "import_excel", "...": "...",
      "references": [              // BARU: data sumber lain yang diganti unggahan; [] kalau tidak ada
        {
          "source": "mobile", "status_code": "K",
          "recorded_by": null,                          // LastEditor { id, name, role, sub_unit_name } atau null
          "recorded_at": "2026-10-05T07:58:00+07:00",   // kapan data itu disimpan
          "replaced_at": "2026-10-30T10:12:00+07:00"    // kapan diganti unggahan
        }
      ]
    }
  ],
  "overtime": [ /* hanya lembur yang berlaku */ ],
  "replaced_overtime": [           // BARU: lembur mobile / manual yang diganti unggahan
    { "id": "...", "date": "2026-10-12", "start_time": "17:00", "end_time": "19:00", "duration_minutes": 120,
      "overtime_type": "reguler", "description": "...", "source": "manual",
      "updated_by": { "...": "..." }, "updated_at": "...", "replaced_at": "2026-10-30T10:12:00+07:00" }
  ]
}
```

Admin Sub Unit: hanya referensi tanggal / lembur yang dapat diakses akun itu (aturan `is_accessible` yang sama).

## D. Penyimpanan referensi (saran, boleh disesuaikan)

- Daftar hadir: tabel baru mis. `attendance_day_references` (`employee_id`, `date`, `source`, `status_code`,
  `recorded_by`, `recorded_at`, `fingerprint_conversion_id` nullable, `replaced_by_import_batch_id`, `replaced_at`).
  Simpan **satu referensi terbaru per (karyawan, tanggal, sumber)**; penggantian berikutnya menimpa referensi sumber
  yang sama. `replaced_by_import_batch_id` nullable (penggantian bisa juga oleh finger print / mobile / manual); boleh
  diganti kolom umum mis. `replaced_by_source`.
- Lembur: kolom `replaced_at` (+ penanda penggantinya) di `overtime_entries` (null = berlaku), atau tabel
  terpisah. Semua query hitungan (rekap, upah, DW, batas jam, template, daftar lembur) wajib mengecualikannya.
- Ikut kunci periode: setelah upah dikunci, referensi tidak berubah.

## E. Yang TIDAK berubah

- Template unduhan: hanya data yang berlaku (bukan referensi).
- Penolakan karena baris salah, periode dikunci, dan baris karyawan sub unit lain (`outside_sub_unit`).
- Hitung Rekomendasi Lembur DW: tetap menambah jam di atas lembur manual / mobile (bukan penggantian), seperti sekarang.
- Absen jam masuk / pulang manual (Rekap Hadir › Absen Manual, `attendance_events`): jam yang sudah ada tetap tidak
  ditimpa. Aturan "data terakhir" ini hanya untuk **kode Daftar Hadir** (`attendance_days`) dan **baris lembur**.

## F. Data terakhir yang berlaku untuk SEMUA penulisan (revisi 1 Des 2026)

### F1. Daftar Hadir (`attendance_days`)

- `AttendanceDayService::writeMany()`: hapus pemeriksaan `priority()`. Penulisan dari sumber mana pun selalu mengganti
  isi tanggal itu (kecuali periode dikunci). `AttendanceWriteOutcome::Conflict` tidak dipakai lagi.
- Kalau kode berbeda dan sumber lama **berbeda** dengan sumber baru: simpan data lama sebagai referensi (bagian D).
  Sumber sama (mis. manual → manual, Excel → Excel): tidak perlu referensi.
- Kode sama dengan yang tersimpan: tidak mengubah apa pun (sumber tetap).
- Berlaku untuk: unggah Excel (bagian A), Konversi Finger Print, absen mobile / atasan, pengajuan izin / sakit / cuti
  yang disetujui, koreksi manual (`PUT /employees/{id}/attendance`).

### F2. Konversi Finger Print

- Tanggal yang **ada scan** menjadi K walaupun sebelumnya berkode dari pengajuan, mobile / atasan, atau koreksi
  manual. Data lama jadi referensi.
- Tanggal **tanpa scan**: data mobile / atasan, pengajuan, dan koreksi manual **tetap** (mesin tidak punya data hari
  itu). Aturan untuk data Excel tanpa scan tidak berubah (kode selain K tetap; K dihapus; L bila jadwal libur).
- Kontrak pratinjau tetap, tetapi ARTI berubah (FE sudah menyesuaikan):
  - `flag: "conflict"` = **mengganti**: ada scan, sebelumnya kode lain dari pengajuan / mobile / manual. Sel dikirim
    dengan `code: "K"`, `source: "finger_print"`, dan dihitung di `k_days`.
  - `flag: "from_mobile"` = sudah **K** dari mobile (isinya sama). Kode mobile selain K + ada scan = `conflict`.
  - `summary.conflict_count` / hasil terapkan `conflict_count` = jumlah tanggal yang diganti.
  - Hasil terapkan `kept_days` = jumlah tanggal `from_mobile` saja.
- Batalkan penerapan (`cancel-apply`): kembalikan data lama dari referensi untuk tanggal yang diganti konversi itu.
  Kalau sulit, tanyakan pemilik.

### F3. Lembur (`overtime_entries`)

- Penulisan lembur baru (unggah, persetujuan lembur mobile, tambah / ubah manual `POST/PUT /overtime-entries`) yang
  **tumpang tindih** dengan lembur **jenis sama** milik karyawan yang sama dari **sumber lain** tidak lagi ditolak.
  Lembur lama ditandai diganti (referensi) dan dikeluarkan dari semua hitungan.
- Tumpang tindih dengan lembur **jenis lain**: tetap ditolak seperti sekarang.
- Tumpang tindih dengan sumber **sama** pada tambah / ubah manual: tetap ditolak (admin mengubah baris itu sendiri).

### F4. Respons

Isian yang sama dengan bagian C: `references[]` di detail tanggal, `replaced_overtime[]`, `replaced_count` di rekap,
kini juga terisi oleh penggantian dari finger print / mobile / manual, bukan hanya unggahan.

## G. Approval Lembur web — tandai lembur disetujui yang sudah diganti (tambahan 1 Des 2026)

Pemilik minta halaman Approval Lembur (web) menandai pengajuan lembur mobile yang **sudah disetujui lalu diganti** data
lebih baru (unggah Excel, tambah / ubah manual, pengajuan mobile lain yang disetujui, rekomendasi). Sama dengan
`replaced_by_admin` di aplikasi mobile, tetapi dengan keterangan.

`GET /overtime-requests` (baris tabel) dan `GET /overtime-requests/{id}` (detail), tambahkan **`replaced`**:

```jsonc
"replaced": null,                       // masih berlaku (juga untuk status selain approved)
"replaced": {
  "replaced_at": "2026-10-30T10:12:00+07:00",
  "by_source": "import_excel",          // import_excel | manual | mobile | rekomendasi_sistem
  "by": { "id": "...", "name": "Rina" }, // akun yang mengganti; null = tanpa akun
  "by_number": null                     // No. pengajuan pengganti bila by_source = mobile, mis. "LB-2026-11-0040"
}
```

- Status tetap `approved` (filter `status[]` tidak berubah). FE menampilkan badge **"Diganti"** (mengalahkan
  "Disesuaikan") dan peringatan di halaman detail.
- `GET /overtime-requests/summary`: lembur yang sudah diganti **tidak dihitung** di biaya disetujui
  (`by_status.approved.estimated_cost`, `approved_cost_by.*`), sejalan dengan rekap & upah. Jumlah (`count`) status
  approved boleh tetap menghitungnya.
- Saringan kolom Status `GET /overtime-requests?status[]=`: nilai baru **`replaced`** = approved yang sudah diganti.
  Sejak itu **`approved` = approved yang masih berlaku** (tanpa yang diganti). Nilai lain tidak berubah; bisa digabung
  (`status[]=approved&status[]=replaced` = semua yang disetujui).
