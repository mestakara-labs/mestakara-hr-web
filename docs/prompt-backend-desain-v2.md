# Prompt untuk Tim Backend: Penyesuaian Web Admin Desain v2

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end web (23 November 2026) sebagai **DRAF** kontrak untuk web admin desain v2. Draf ini dilengkapi setiap
> kali satu bagian front end selesai dibuat dengan mock; bagian yang sudah dipakai front end diberi tanda **[dipakai FE]**.
> Front end akan menyesuaikan diri dengan kontrak akhir yang benar-benar dibuat backend.
> Acuan desain: `design/hr-web-admin.figcraft.v2.figcraft` dan ringkasannya `design/prompt-update-web-desain-v2.md`.
> Lanjutan dari `apps/mestakara-hr/web/docs/prompt-backend-mobile.md` (fitur penunjang mobile, sudah dibuat backend).

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR). Web admin direvisi besar (desain v2): menu baru,
halaman baru (Approval Lembur, Rekap Lembur, Unggah Lembur, detail absensi & upah per karyawan), absen manual oleh atasan/admin,
dan penyeragaman tabel. Tugasmu menyediakan endpoint web admin yang dibutuhkan. API mobile `/api/v1/mobile/*` tidak berubah,
KECUALI yang disebut eksplisit di bawah.

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada:
   Controller → Request → Service → Resource, Enum di `app/Enums`, RBAC lewat `App\Enums\Ability` + middleware `can:` dan `sub-unit`.
2. Buat rencana kerja per bagian dulu dan minta konfirmasi pemilik sebelum mengubah file. Kerjakan berurutan A → I.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Jangan menambah dependency tanpa persetujuan.
5. Respons web tetap `{ success, message, data, errors? }`, field snake_case, daftar berhalaman `{ items, meta: { current_page,
   per_page, total, last_page } }` seperti `/audit-logs`. Tanggal `YYYY-MM-DD`, waktu ISO 8601 dengan zona `+07:00`, uang dalam
   rupiah (integer), durasi dalam menit (integer) kecuali disebut lain.
6. Semua perubahan oleh admin web masuk audit log (pola yang sudah ada), kecuali yang disebut lain.
7. Angka pengali, pembagi, dan pembulatan lembur SELALU diambil dari `overtime_settings` (`hourly_divisor`,
   `first_hour_multiplier`, `next_hour_multiplier`, `rounding`, `time_step_minutes`). Jangan di-hardcode.
8. Di akhir, tulis ringkasan kontrak API final (field, kode status, kode error) untuk front end web.

## Urutan prioritas

Front end web saat ini tersambung ke backend ini (`AUTH_MOCK=false`). Urutan yang paling membantu:

1. **G** `GET /attendance-locations/{id}` — halaman Edit Lokasi Absen gagal 405 tanpa ini (FE memakai cadangan sementara).
2. **I** ringkasan & ekspor Akun & Perangkat, **A** bentuk `employee` seragam (sudah dipakai FE dengan penyesuai sementara).
3. **E** Rekap Daftar Hadir, tab Mood, absen manual — sedang dikerjakan FE.
4. **F**, lalu **B**, **C**, **D**, **H** mengikuti urutan pengerjaan FE.

## Keputusan pemilik (23 November 2026)

1. **Nama peran di layar** berganti: "Admin SDM" tampil sebagai **Superadmin**. Untuk sekarang front end hanya mengganti label;
   nilai `role` di API tetap `"Admin SDM"` / `"Admin Sub Unit"`. Bila backend ingin mengganti nilainya menjadi `"Superadmin"`,
   lakukan sekaligus di resource login/me, `/users`, `/audit-logs`, dan `last_editor` unggah absensi, lalu beri tahu front end.
   Pesan error yang menyebut peran (mis. "Admin SDM aktif terakhir tidak boleh dihapus.") diganti menjadi "Superadmin ...".
2. Label status `pending_hr` di semua teks dari server menjadi **"Menunggu Verifikasi"** (bukan "Menunggu SDM" / "Menunggu
   Verifikasi SDM"). Langkah timeline "Verifikasi Admin SDM" menjadi "Verifikasi Superadmin".
3. **Lembur dipisah dari Approval Izin/Cuti.** Pengajuan `type=overtime` tidak lagi tampil di `/self-service-requests` web; punya
   endpoint sendiri (Bagian C). Data tetap boleh di tabel yang sama.
4. **Hanya Superadmin** yang boleh menyesuaikan jam lembur yang disetujui. Admin Sub Unit tidak.
5. **Tidak ada anggaran lembur.** Ringkasan biaya hanya menjumlahkan estimasi biaya.
6. Lembur yang dihitung di Rekap Lembur hanya yang **disetujui** (termasuk yang disesuaikan). Menunggu dan ditolak tidak.
7. Jam shift diambil dari master Shift, bukan dari teks desain (desain memakai beberapa jam contoh yang berbeda).
8. Menu Mood & Curhat dan Slip Upah di Aplikasi tidak lagi berdiri sendiri; isinya menjadi tab di Rekap Daftar Hadir dan Daftar
   Upah. Endpoint `/wellbeing/*` dan `/payslips/*` yang sudah ada tetap dipakai.

## Hak akses (tambah ke `App\Enums\Ability` dan matriks peran)

| Ability | Superadmin | Admin Sub Unit | Dipakai untuk |
|---|---|---|---|
| `lembur.approval` | ✓ | – | Approval Lembur: lihat, setujui, tolak, setujui massal |
| `lembur.sesuaikan` | ✓ | – | ubah jam lembur yang disetujui |
| `lembur.rekap` | ✓ | ✓ (sub unitnya) | Rekap Lembur + ekspor |
| `absen-manual.kelola` | ✓ | ✓ (sub unitnya) | Tambah Absen Karyawan (per karyawan / per regu), batalkan |
| `rekap-hadir.lihat` | ✓ | ✓ (sub unitnya) | Rekap Daftar Hadir, detail absensi karyawan |

Ability lama tetap: `absen-bertanda.tinjau`, `mood.lihat` (tab Mood & Curhat hanya untuk yang punya ini), `pengajuan.verifikasi`,
`upah.kelola` (angka upah), `lokasi-absen.kelola`, `absensi.kelola` (unggah). Tanyakan ke pemilik bila `rekap-hadir.lihat` cukup
digabung dengan `absen-bertanda.tinjau`.

---

## Bagian A: Pola bersama untuk tabel karyawan

Desain v2 menyeragamkan kolom identitas karyawan di SEMUA tabel: Karyawan (nama + foto), NIK, No. Registrasi, Status Karyawan,
Jabatan, Bidang, Subunit, Objek Penempatan, Regu. Supaya front end tidak memanggil banyak endpoint, setiap item daftar yang
memuat karyawan (Approval Izin/Cuti, Approval Lembur, Rekap Lembur, Rekap Daftar Hadir, Slip, Akun & Perangkat) memakai bentuk
`employee` yang sama:

```json
"employee": {
  "id": "uuid", "name": "Siti Aminah", "photo_url": null,
  "nik": "3201...", "registration_number": "CSL-0123",
  "employment_status": "Karyawan Casual",
  "position_title": "Pemandu Wisata", "division_name": "Wisata",
  "sub_unit": { "id": "uuid", "name": "Gunung Mas" },
  "placement_object_name": "Kebun Teh", "work_group_name": "Regu A"
}
```

Nilai yang tidak ada = `null`. Posisi/penempatan diambil **pada tanggal data** (tanggal absen/lembur), bukan hari ini.

Header kolom di front end punya pencarian dan saringan. Setiap daftar menerima query umum: `search` (nama/NIK/No. Registrasi),
`sub_unit_id`, `employment_status`, `division_id`, `work_group_id`, `placement_object_id`, `sort` (`field` atau `-field`),
`page`, `per_page`. Filter periode memakai `date_from` & `date_to` (`YYYY-MM-DD`), bukan lagi `period=YYYY-MM`, kecuali endpoint
yang memang per bulan (disebut di bawah). Endpoint lama yang menerima `period` tetap menerimanya.

## Bagian B: Approval Izin/Cuti (perubahan `/self-service-requests`)

- `GET /self-service-requests` dan `/summary`: **buang `type=overtime`** dari hasil web. `meta.counts` per jenis menjadi
  Semua / Izin / Cuti / Dinas Luar. Terima `date_from`, `date_to` selain `period`.
- `GET /self-service-requests/summary` tambah `flow`: jumlah per tahap untuk kartu Alur Approval
  `{ submitted, pending_supervisor, pending_hr, approved, rejected }` pada rentang tanggal.
- Item daftar memakai `employee` Bagian A.
- `GET /self-service-requests/{id}`: `leave_accumulation` tidak dipakai lagi di layar detail cuti (boleh tetap dikirim).
- `POST /self-service-requests/verify-bulk` — respons per id **wajib** memuat hasil sebagian gagal:
  `{ approved: [{ id }], failed: [{ id, message }] }`. Front end menampilkan rekap sebelum mengirim (jumlah pengajuan, karyawan,
  total hari) dan menghitungnya sendiri dari daftar; tidak perlu endpoint pratinjau.

### Tambahan B (24 Nov, keputusan pemilik: tabel server seperti Rekap Daftar Hadir) [dipakai FE]

- Item daftar tambah:
  ```json
  { "submitted_at": "2026-11-03T18:10:00+07:00", "duration": { "days": 3, "hours": null } }
  ```
  `duration.days` = **hari kerja menurut jadwal** (bukan hari kalender; dipakai kolom Durasi dan angka "N hari Izin/Cuti" di
  dialog Setujui N pengajuan). Izin per jam → `days: 0, hours: 2`. `supervisor.decided_at` tetap.
- Saringan judul kolom (banyak nilai, `x[]=a&x[]=b` atau `x=a,b`, salah satu cocok): `type[]`, `status[]`, `position_title[]`,
  `sub_unit_ids[]` (sub unit lain = 403 untuk Admin Sub Unit), `placement_object_name[]`, `work_group_name[]`,
  `supervisor_name[]`, `supervisor_decision[]` (`approved|rejected|pending`). `type` / `status` satu nilai tetap diterima.
  Identitas jabatan/penempatan/regu dinilai PADA tanggal mulai (sama seperti saringan yang sudah ada).
- `sort` = `employee|start_date|submitted_at` (`-` turun). **Bawaan `-submitted_at`** (permohonan terbaru dulu).
- `GET /self-service-requests/summary` → `flow` tambah `avg_process_days` (rata-rata hari dari diajukan sampai keputusan akhir,
  1 desimal, pengajuan yang selesai dalam rentang; null bila belum ada), `pending_supervisor_overdue` (dalam rentang, lewat
  `supervisor_reminder_days`), `rejected_by_supervisor`, `rejected_by_hr`.
- `GET /self-service-requests/export` (BARU) — Excel, saringan sama dengan daftar (tanpa halaman), kolom = 18 kolom tabel web
  (Karyawan, NIK, No. Registrasi, Jabatan, Subunit, Objek Penempatan, Regu, Jenis, Rincian, Tanggal Mulai, Tanggal Selesai,
  Durasi, Diajukan, Atasan, Keputusan Atasan, Lampiran, Status). Nama file "Approval Izin Cuti YYYY-MM-DD sd YYYY-MM-DD.xlsx".
  Hak `pengajuan.verifikasi`.
- Tampilan awal web = semua status (bukan hanya Menunggu Verifikasi), terbaru dulu; kartu Alur Approval menyaring status.

## Bagian C: Approval Lembur (BARU)

Lembur dari aplikasi mobile (`type=overtime`) yang sudah disetujui atasan masuk ke Superadmin. Superadmin bisa menyetujui apa
adanya, menyesuaikan jam lalu menyetujui, atau menolak. Setelah disetujui → buat `OvertimeEntry` sumber `mobile` di periode
berjalan (sama dengan verifikasi lama) memakai jam **disetujui**.

### Perhitungan biaya (server, satu service dipakai semua endpoint)

```
tarif_dasar_per_jam = gaji_pokok ÷ hourly_divisor                 (gaji pokok dari skema upah aktif pada tanggal lembur)
jam_dibayar         = min(durasi_jam, 1) × first_hour_multiplier + max(durasi_jam − 1, 0) × next_hour_multiplier
biaya               = round_to(tarif_dasar_per_jam × jam_dibayar, rounding)
durasi disetujui    = dibulatkan ke bawah per time_step_minutes (30 menit)
```

Sama persis dengan `overtimePay` di front end (`src/features/pengaturan-lembur/domain/overtime-rules.ts`).

### Endpoint

- `GET /overtime-requests` — query umum Bagian A + `date_from`, `date_to`, `status`
  (`pending_supervisor|pending_hr|approved|rejected`). Item:
  ```json
  {
    "id": "uuid", "number": "LBR-2026-11-0012", "employee": { "...": "Bagian A" },
    "date": "2026-11-12",
    "requested": { "start": "16:00", "end": "19:30", "duration_minutes": 210 },
    "approved": { "start": "16:00", "end": "19:00", "duration_minutes": 180 } ,
    "clock_out_at": "19:05", "shift": { "code": "P", "name": "Pagi", "start": "07:00", "end": "16:00" },
    "hourly_rate": 17341,
    "requested_cost": 60700, "approved_cost": 52000, "cost_difference": -8700,
    "reason": "Persiapan acara rombongan", "supervisor": { "name": "Budi", "decision": "approved", "decided_at": "ISO" },
    "status": "pending_hr", "is_adjusted": true
  }
  ```
  `approved` = `null` dan `approved_cost` = `null` selama belum disetujui. `clock_out_at` = jam absen pulang hari itu (null bila
  belum ada). `hourly_rate` dan semua angka biaya hanya dikirim bila user punya `upah.kelola`; selain itu `null`.
- `GET /overtime-requests/summary` — query sama (tanpa `status`). Respons:
  ```json
  {
    "by_status": {
      "pending_supervisor": { "count": 4, "minutes": 720, "estimated_cost": 310000 },
      "pending_hr": { "count": 9, "minutes": 1500, "estimated_cost": 650000 },
      "approved": { "count": 31, "minutes": 5400, "estimated_cost": 2340000 },
      "rejected": { "count": 3, "minutes": 360, "estimated_cost": 0 }
    },
    "approved_cost_by": {
      "sub_unit": [{ "id": "uuid", "name": "Gunung Mas", "minutes": 2100, "cost": 910000, "count": 12 }],
      "employment_status": [{ "name": "Karyawan Casual", "minutes": 0, "cost": 0, "count": 0 }],
      "division": [{ "id": "uuid", "name": "Wisata", "minutes": 0, "cost": 0, "count": 0 }],
      "placement_object": { "top": [{ "id": "uuid", "name": "Kebun Teh", "minutes": 0, "cost": 0, "count": 0 }], "others_count": 7, "others_cost": 120000 }
    }
  }
  ```
  Setiap daftar diurutkan dari biaya tertinggi. `placement_object.top` = 5 tertinggi.
- `GET /overtime-requests/{id}` — item + `calculation` untuk jam diajukan dan (bila ada) jam disetujui:
  `{ base_salary, hourly_divisor, hourly_rate, first_hour: { hours, multiplier, amount }, next_hours: { hours, multiplier,
  amount }, total_before_rounding, total }`, `timeline` (pola sama dengan pengajuan), `adjustment` bila disesuaikan:
  `{ reason, note_for_employee, adjusted_by: { id, name }, adjusted_at }`.
- `POST /overtime-requests/{id}/calculate` — **tanpa menyimpan**, untuk form Sesuaikan Lembur: `{ start, end }` → `{ duration_minutes
  (sudah dibulatkan), calculation, cost, cost_difference }`. 422 bila `end` melewati `clock_out_at` atau `start ≥ end`.
  (Front end juga menghitung sendiri untuk tampilan langsung; endpoint ini sumber angka resmi sebelum konfirmasi.)
- `POST /overtime-requests/{id}/approve` — `{ start?, end?, adjustment_reason?, note_for_employee? }`.
  - Tanpa `start`/`end` = disetujui sesuai jam diajukan.
  - Dengan `start`/`end` berbeda dari diajukan = **penyesuaian**: butuh `lembur.sesuaikan`; `adjustment_reason` wajib.
  - Hanya status `pending_hr`. 422 bila periode upah sudah dikunci, `end` > `clock_out_at`, atau durasi melewati
    `max_hours_per_day` / `max_hours_per_week`.
  - Efek: status `approved`, simpan jam & biaya disetujui, buat `OvertimeEntry`, notifikasi ke karyawan (memuat jam disetujui dan
    `note_for_employee` bila disesuaikan), audit log `lembur` aksi `approved` / `adjusted` dengan nilai sebelum & sesudah.
- `POST /overtime-requests/{id}/reject` — `{ reason_code (not_needed|no_clock_out|too_late|other), reason, note_for_employee? }`.
- `POST /overtime-requests/approve-bulk` — `{ ids: [] }`; disetujui sesuai jam diajukan. Respons `{ approved: [{ id, cost }],
  failed: [{ id, message }], totals: { count, minutes, cost } }`.

### Tambahan C (24 Nov, keputusan pemilik: tabel server seperti Tambahan B) [dipakai FE]

- `GET /overtime-requests` — saringan judul kolom banyak nilai (`x[]=a&x[]=b` atau `x=a,b`, salah satu cocok): `status[]`,
  `employment_status[]`, `position_title[]`, `division_name[]`, `sub_unit_ids[]` (sub unit lain = 403 untuk Admin Sub Unit),
  `placement_object_name[]`, `work_group_name[]`, `supervisor_name[]`, `supervisor_decision[]` (`approved|rejected|pending`).
  Identitas dinilai PADA tanggal lembur. Satu nilai lama tetap diterima. `search` = nama / NIK / No. Registrasi / nomor.
- `sort` = `employee|date|approved_cost|submitted_at` (`-` turun). **Bawaan `-submitted_at`** (terbaru dulu), semua status.
  Item tambah `submitted_at` (ISO +07:00) bila belum ada.
- `GET /overtime-requests/summary` tambah `adjusted: { count, minutes_diff, cost_diff }` — lembur disetujui dalam rentang yang
  jamnya disesuaikan admin; `minutes_diff` & `cost_diff` = disetujui − diajukan (negatif = hemat). Untuk lencana
  "Disesuaikan admin: −7 jam · hemat Rp96.400". `cost_diff` null tanpa `upah.kelola`.
- `POST /overtime-requests/reject-bulk` (BARU) — `{ ids: [], reason_code, reason, note_for_employee? }` → `{ rejected: [{ id }],
  failed: [{ id, message }] }`. Aturan sama dengan tolak satuan (hanya `pending_hr`), audit `lembur` `ditolak` per lembur.
- `GET /overtime-requests/export` (BARU) — Excel 26 kolom tabel web (Karyawan, NIK, No. Registrasi, Status Karyawan, Jabatan,
  Bidang, Subunit, Objek Penempatan, Regu, Tanggal, Mulai/Selesai/Durasi Diajukan, Mulai/Selesai/Durasi Disetujui, Absen Pulang,
  Tarif Dasar/Jam, Biaya Diajukan, Biaya Disetujui, Selisih, Alasan Lembur, Atasan, Keputusan Atasan, Status), saringan & urutan
  sama dengan daftar. Nama file "Approval Lembur YYYY-MM-DD sd YYYY-MM-DD.xlsx". Hak `lembur.approval`; kolom biaya kosong tanpa
  `upah.kelola`.
- Alasan penyesuaian (`adjustment_reason`) tetap teks bebas: FE memberi pilihan cepat (Melebihi jam absen pulang, Melebihi batas
  jam lembur, Pekerjaan selesai lebih cepat) + "Lainnya" (teks bebas), lalu mengirim teksnya.

## Bagian D: Rekap Lembur (BARU)

Hanya lembur berstatus disetujui, dirangkum per karyawan.

- `GET /overtime-recap` — query umum Bagian A + `date_from`, `date_to`. Item per karyawan:
  `{ employee, overtime_count, overtime_dates: ["2026-11-03", ...], requested_minutes, approved_minutes, difference_minutes,
  hourly_rate, total_cost, payroll_status: "included|not_included|locked" }`. `meta.totals`: `{ overtime_count,
  requested_minutes, approved_minutes, total_cost }` untuk seluruh hasil saringan (bukan hanya halaman ini).
- `GET /overtime-recap/summary` — `{ total_minutes, total_cost, employees_count, previous_period: { total_minutes, total_cost,
  change_rate } , cost_by_sub_unit: [{ id, name, cost, minutes }], cost_by_week: [{ week_start, week_end, cost, minutes }] }`.
  `previous_period` = rentang dengan panjang sama tepat sebelum `date_from`.
- `GET /overtime-recap/{employee}` — query `date_from`, `date_to`. `{ employee, items: [{ id, date, requested, approved,
  calculation, cost, approved_by: { name }, approved_at, is_adjusted }], pending: { count, minutes } }`.
- `GET /overtime-recap/export` — query sama + `format=xlsx|pdf`, `layout=per_employee|per_date`. Balas file (pola
  `/payroll/export`).

### Tambahan D (24 Nov, keputusan pemilik) [dipakai FE]

- **`previous_period` diganti** menjadi rentang tanggal yang SAMA di bulan sebelumnya (desain: "Dibanding Oktober 2026 · periode
  1–22 Okt"), dipotong ke akhir bulan bila bulan itu lebih pendek (31 Mar → 28/29 Feb). Kirim juga `date_from`, `date_to`,
  `employees_count`, `overtime_count`.
- `GET /overtime-recap` — saringan judul kolom banyak nilai (`x[]=` atau `x=a,b`): `employment_status[]`, `position_title[]`,
  `division_name[]`, `sub_unit_ids[]` (sub unit lain = 403 untuk Admin Sub Unit), `placement_object_name[]`, `work_group_name[]`,
  `payroll_status[]` (`included|not_included|locked`). Satu nilai lama tetap diterima. Filter halaman tetap `sub_unit_id`,
  `employment_status`, `division_id`. **Bawaan `sort=-total_cost`** (desain: "Urut: Total Biaya tertinggi").
- Item daftar tambah `payroll_period` (`"YYYY-MM"`, periode Daftar Upah tempat lembur masuk; bila tanggal lembur karyawan
  melintasi bulan, ambil bulan tanggal terakhir) → FE menulis "November 2026 · Draf" / "· Masuk" / "· Dikunci".
- `GET /overtime-recap/summary` tambah:
  ```json
  {
    "requested_minutes": 3180, "overtime_count": 17,
    "cost_by_employment_status": [{ "name": "Karyawan Casual", "cost": 884000, "minutes": 2160, "count": 12 }],
    "employees": { "active_total": 186, "once": 6, "twice": 4, "three_plus": 1, "longest_minutes": 240 }
  }
  ```
  `cost_by_employment_status` urut biaya tertinggi, termasuk status dengan biaya 0 bila ada karyawan aktif status itu (desain
  menampilkan "Tetap Rp0"). `active_total` = karyawan aktif dalam cakupan filter halaman. `longest_minutes` = durasi satu lembur
  disetujui terpanjang.
- `GET /overtime-recap/{employee}` — tiap item tambah `shift: { code, name, start, end } | null`, `clock_out_at` ("HH:MM" | null),
  `supervisor: { name } | null` (atasan yang menyetujui), `requested_minutes_before_adjustment` tidak perlu (sudah ada
  `requested`). `approved_by` tetap (Superadmin yang memverifikasi). Tambah `summary: { overtime_count, requested_minutes,
  approved_minutes, total_cost, requested_count }` (`requested_count` = semua pengajuan lembur di periode, termasuk yang
  menunggu/ditolak, untuk teks "dari 3 pengajuan").
- `GET /overtime-recap/export` tambah `include_summary=1` (lembar/bagian ringkasan per subunit & per status karyawan).
- **BARU** `GET /overtime-recap/{employee}/export?date_from&date_to&format=pdf|xlsx` — rincian lembur satu karyawan (tombol
  Unduh PDF di layar Rincian Karyawan). Nama file "Rekap Lembur {nama} YYYY-MM-DD sd YYYY-MM-DD.pdf". Hak `lembur.rekap`.

## Bagian E: Rekap Daftar Hadir, tab Mood & Curhat, dan absen manual

Halaman "Absen Bertanda" menjadi **Rekap Daftar Hadir**: SEMUA absen (bukan hanya yang bertanda), satu baris per karyawan per
tanggal, dengan ringkasan untuk manajemen. Acuan: page 07 desain v2 (frame "Rekap Daftar Hadir – Tab Daftar Hadir", "– Tabel
Lengkap (Semua Kolom)", "– Tambah Absen Karyawan (Per Karyawan / Per Regu)", "Tab Mood & Curhat").

### E1. Daftar & ringkasan (`rekap-hadir.lihat`; Admin Sub Unit = sub unitnya pada tanggal absen)

Semua endpoint E1 menerima filter halaman: `date_from`, `date_to` (wajib), `sub_unit_id`, `work_group_id`.

- `GET /attendance-records` — DIHALAMANKAN SERVER (±7.000 baris/bulan). Query = filter halaman + query umum Bagian A + saringan
  judul kolom (semua opsional, boleh berulang `x[]=`):
  `position_title[]`, `sub_unit_ids[]`, `placement_object_name[]`, `work_group_name[]` (saringan judul kolom; berbeda dengan
  filter halaman `sub_unit_id`/`work_group_id`), `mode[]` (`regular|field_duty`), `clock_in_note[]`, `clock_out_note[]`
  (`on_time|late|early_leave|no_clock_out|absent`), `flags[]` (`outside_area|offline|by_supervisor|field_duty|manual|
  rejected_period_locked`), `recorded_by[]` (`self|supervisor|admin`), `review_status[]`, `sort` (`employee|date|
  clockInDistance|clockOutDistance`, `-` = turun; bawaan `-date`). `search` mencari nama, NIK, dan No. Registrasi. Item (23 kolom):
  ```json
  {
    "id": "uuid", "employee": { "...": "Bagian A, pada tanggal absen" }, "date": "2026-11-03",
    "mode": "regular", "attendance_code": "K", "source": "mobile",
    "shift": { "code": "P", "name": "Pagi", "start": "07:00", "end": "14:00" },
    "clock_in": {
      "event_id": "uuid", "time": "06:52", "time_source": "device", "received_at": "2026-11-03T09:41:00+07:00",
      "sync_delay_minutes": 169, "location_name": "Blok Teh 12", "latitude": -7.195410, "longitude": 107.541870,
      "distance_m": 312, "accuracy_m": 18, "inside_area": false,
      "note": { "code": "on_time", "minutes": 0, "label": "Tepat Waktu" }
    },
    "clock_out": { "...": "sama; null bila belum absen pulang" },
    "flags": ["outside_area", "offline"],
    "recorded_by": { "type": "self", "name": "Siti Rahmawati" },
    "manual_attendance_id": null,
    "review": { "status": "pending", "events": [{ "id": "uuid", "status": "pending" }] }
  }
  ```
  - `note.code`: `on_time | late | early_leave | no_clock_out` dengan `minutes` (mis. terlambat 18 menit), dihitung dari shift
    hari itu dengan toleransi 10 menit (pengaturan backend). Untuk dinas luar, shift = jam dinas luar.
  - `distance_m` / `accuracy_m` / `inside_area` = null untuk absen oleh atasan, dinas luar, dan manual (tanpa cek area).
  - `recorded_by.type`: `self` (Mandiri), `supervisor` (nama atasan), `admin` (absen manual; nama admin).
  - `review` = null bila hari itu tidak ada absen bertanda. `review.status` = status terburuk (`needs_correction > pending >
    awaiting_supervisor > corrected > reviewed`). `review.events` = setiap absen bertanda hari itu dengan statusnya sendiri; FE
    mengirim id yang `pending` ke `POST /flagged-attendances/review` dan id-nya ke `/direct-correction` (endpoint lama, tetap).
- `GET /attendance-records/summary` — filter halaman saja. Isi 4 kartu + kartu per subunit + 3 kartu peringkat:
  ```json
  {
    "attendance": { "rate": 94.2, "present_days": 4812, "scheduled_days": 5108,
                    "from_app": 4701, "manual": 111, "field_duty": 18, "avg_present_per_day": 301 },
    "punctuality": { "rate": 91.4, "on_time": 4400, "late": 412, "avg_late_minutes": 14, "early_leave": 96, "no_clock_out": 41 },
    "absence": { "days": 296, "rate": 5.8, "permit": 112, "sick": 74, "leave": 61, "without_notice": 49 },
    "needs_review": { "unreviewed": 38, "flagged_total": 420, "outside_area": 19, "offline": 9,
                      "rejected_period_locked": 8, "awaiting_supervisor": 2 },
    "by_sub_unit": [{ "id": "uuid", "name": "Agrowisata Malabar", "employees": 20, "attendance_rate": 93.3,
                      "punctuality_rate": 90.8, "late": 47, "early_leave": 11, "absent": 37, "without_notice": 8,
                      "unreviewed": 5 }],
    "unit_total": { "employees": 186, "attendance_rate": 94.2, "punctuality_rate": 91.4, "late": 412, "early_leave": 96,
                    "absent": 296, "without_notice": 49, "unreviewed": 38 },
    "ranking": {
      "most_diligent":  [{ "employee": { "...": "Bagian A" }, "attendance_rate": 100, "present_days": 19, "scheduled_days": 19,
                           "on_time_days": 19 }],
      "needs_attention": [{ "employee": {}, "attendance_rate": 63, "present_days": 12, "scheduled_days": 19,
                            "absence_note": "4 tanpa ket." }],
      "most_late":       [{ "employee": {}, "late_count": 9, "avg_late_minutes": 21 }]
    }
  }
  ```
  `by_sub_unit` diurutkan dari kehadiran terendah. Peringkat = 5 karyawan teratas tiap daftar (`most_diligent`: kehadiran lalu
  ketepatan tertinggi; `needs_attention`: kehadiran terendah; `most_late`: jumlah terlambat terbanyak).
- `GET /attendance-records/export` — query sama dengan daftar; file Excel 23 kolom, nama file dari backend.

### E2. Tab Mood & Curhat (`mood.lihat`, khusus Superadmin) — perubahan `/wellbeing/*`

- `GET /wellbeing/summary` dan `GET /wellbeing/notes` menerima `date_from`, `date_to`, `sub_unit_id`, `work_group_id` (selain
  `period` lama). Ringkasan ditambah (untuk 4 kartu + grafik + kartu regu):
  ```json
  {
    "mood_coverage": { "rate": 71, "with_mood": 4602, "events": 6482, "clock_in": 2410, "clock_out": 2192, "without_mood": 1880,
                       "employees": 168 },
    "mood_distribution": { "top": "senang", "top_rate": 36, "top_change_rate": 4,
                           "counts": { "senang": 1657, "semangat": 1104, "biasa": 1012, "lelah": 520, "stres": 309 } },
    "notes": { "total": 86, "anonymous": 31, "named": 55, "new": 23, "read": 41, "follow_up": 5, "done": 17 },
    "follow_up": { "open": 5, "by_topic": [{ "label": "Ingin Diskusi dengan Atasan", "count": 2 }], "avg_response_days": 1.5 },
    "by_day": [{ "date": "2026-11-02", "clock_in": { "senang": 0, "semangat": 0, "biasa": 0, "lelah": 0, "stres": 0 },
                 "clock_out": { "...": "sama" } }],
    "by_work_group": [{ "id": "uuid", "name": "Regu Petik A", "sub_unit_name": "Kebun Kertamanah", "tired_stressed_rate": 18 }]
  }
  ```
  `top_change_rate` = selisih poin persen dibanding rentang sebelumnya dengan panjang sama.
- Item `GET /wellbeing/notes` memakai `employee` Bagian A. **Curhat anonim:** `employee` = `null` dan hanya `sub_unit_name` yang
  dikirim (tanpa NIK, jabatan, objek, regu), waktu tetap kasar (keputusan lama PRD 9.2 no. 9 tetap berlaku).
- **[dipakai FE, 23 Nov]** Saringan Daftar Curhat boleh beberapa nilai: `status[]`, `mood[]`, `tag[]`, `anonymous[]` (1 = anonim,
  0 = bernama). Sudah dibuat backend (commit 6eea8e7) dan dipakai FE.

### E3. Absen manual oleh atasan/admin (`absen-manual.kelola`; Admin Sub Unit = karyawan sub unitnya)

**Alasan = teks bebas, WAJIB** (keputusan pemilik 23 Nov 2026): `reason` string 5–500 karakter, bukan kode pilihan. Front end
hanya menyediakan tombol jawaban cepat (mis. "HP rusak atau hilang", "Gangguan sinyal") yang mengisi teks; server tidak perlu
mengenal daftar itu.

- `GET /manual-attendances/context?employee_id=&date=` — isi panel form Per Karyawan: `{ employee: { ...Bagian A,
  supervisor_name }, shift: { code, name, start, end } | null, work_group_locations: [{ id, name }], existing: { clock_in,
  clock_out, source } | null, blocked_reason: null | "period_locked" | "on_leave" | "already_complete" }`.
- `GET /manual-attendances/group-preview?work_group_id=&date=` — isi tabel Per Regu: `{ shift, locations: [{ id, name }],
  members: [{ employee: { ...Bagian A }, current_status: "not_clocked|complete|clock_in_only|clock_out_only|on_leave|
  permit|sick", existing: { clock_in, clock_out } | null, selectable: true, skip_reason: null }] }`.
- `POST /manual-attendances` — **multipart** (karena lampiran). Dua bentuk:
  - per karyawan: `mode=employee`, `employee_id`, `date`, `clock_type` (`in_out|in_only|out_only`), `clock_in`, `clock_out`,
    `location_mode` (`work_location|field_duty`), `location_id` (wajib untuk `work_location`), `field_duty_place` (wajib untuk
    `field_duty`), `reason` (wajib, teks bebas), `note` (opsional), `attachment` (opsional; jpg/png/pdf ≤ 2 MB);
  - per regu: `mode=work_group`, `work_group_id`, `date`, `location_id`, `reason` (wajib), `note`,
    `entries[i][employee_id]`, `entries[i][clock_in]`, `entries[i][clock_out]` (salah satu boleh kosong).
  Respons `{ created: [{ id, employee_id, date }], skipped: [{ employee_id, reason }], failed: [{ employee_id, message }] }`.
  Mengisi `attendance_days` lewat `AttendanceDayService` sumber `manual` (tanda **Manual** di Rekap Daftar Hadir). 422 bila periode
  upah dikunci, karyawan di luar sub unit admin, atau tanggal di masa depan. Jam yang sudah ada dari aplikasi TIDAK ditimpa.
- `GET /manual-attendances/{id}` — `{ id, employee, date, shift, clock_in, clock_out, clock_type, location_mode, location_name,
  reason, note, attachment: { name, size, url } | null, created_by, created_at, cancelled_at, cancelled_by,
  cancel_reason }`.
- `POST /manual-attendances/{id}/cancel` — `{ reason }` (wajib). Menghitung ulang `attendance_days` hari itu. 422 bila periode
  dikunci.
- Audit log entitas `absen_manual` (created, cancelled).

## Bagian F: Riwayat absensi dan upah per karyawan

Dipakai layar "Detail Absensi Karyawan" (`/dashboard/rekap-daftar-hadir/[employeeId]`), "Detail Upah Karyawan"
(`/dashboard/upah/daftar-upah/[employeeId]`), dan tab Histori Absensi / Histori Upah di detail Data Karyawan.

- `GET /employees/{id}/attendance-calendar?month=YYYY-MM` — `{ employee: { ...Bagian A, supervisor_name }, has_attendance_feature,
  month, days: [{ date, status: "present|late|outside_area|permit|sick|leave|holiday|off|absent|upcoming", code: "K|S|L|...",
  clock_in: "06:58", clock_out: "16:02", is_today }], summary: { present, late, outside_area, permit_sick_leave, absent,
  holiday } }`. `has_attendance_feature=false` (mis. karyawan Tetap yang tidak absen lewat aplikasi) → `days` kosong.
- `GET /employees/{id}/attendance-records?date_from=&date_to=` — `{ summary: { work_days, present, late, outside_area,
  permit_sick_leave, absent }, items: [baris seperti `/attendance-records` tanpa `employee`] }`.
- `GET /employees/{id}/attendance-records/{date}` — detail satu tanggal untuk pop up "Detail Absen":
  `{ date, shift, clock_in: { device_time, received_at, sync_delay_minutes, time_source, location_name, distance_m,
  latitude, longitude, accuracy_m, radius_m, device_name, integrity, flags }, clock_out: { ...sama }, work_minutes, mood,
  review: { status, note, reviewed_by, reviewed_at }, note, source }`. Isi curhat TIDAK ikut.
- `GET /employees/{id}/payroll-history?month_from=YYYY-MM&month_to=YYYY-MM` — `{ employee: { ...Bagian A, wage_type,
  payroll_group_name, cost_center_name, bank: { name, account_masked } }, summary: { months, total_net_pay, average_net_pay,
  total_overtime_pay, total_deductions }, items: [{ period, work_days (HKE), gross_pay, overtime_pay, deductions, net_pay,
  status: "draft|locked", payslip: { status, published_at, opened_at, downloaded_at } | null }] }`.
- `GET /employees/{id}/payroll-history/trend?year=2026` — `{ year, months: [{ period, net_pay, is_estimate }] }`. Bulan berjalan
  yang belum dikunci = `is_estimate: true`.
- `GET /employees/{id}/payroll-history/{period}` — rincian satu periode: `{ period, wage_info: { wage_type, base_salary,
  daily_rate, work_days }, earnings: [{ label, amount }], deductions: [{ label, amount }], net_pay, payslip }`. Boleh memakai
  ulang isi `GET /payslips/{period}/{employee}`.
- Semua angka upah hanya untuk `upah.kelola`; Admin Sub Unit hanya karyawan sub unitnya.
- **Usulan (24 Nov, opsional):** `GET /employees/{id}/attendance-records/export?date_from=&date_to=` → Excel Daftar Kehadiran
  satu karyawan (kolom sama dengan tabel Rekap Daftar Hadir), untuk tombol Ekspor di Detail Absensi Karyawan. Selama belum
  ada, FE tidak menampilkan tombol Ekspor di layar itu. **Sudah dibuat backend (3a7402b) dan dipakai FE.**
- Catatan FE: kartu "Lembur" di Daftar Kehadiran desain belum punya data di `summary`; FE memakai kartu "Tidak Hadir". Bila ingin
  sesuai desain, tambahkan `overtime_minutes` ke `summary` (opsional). **Sudah dibuat backend dan dipakai FE.**

### Tambahan F2 (24 Nov, layar Detail Upah Karyawan, tahap J) [dipakai FE]

Desain: kartu karyawan "Harian · Rp95.000/hari · HKE 25", tabel per bulan berkolom K | Gaji Upah | Lembur (+ jam) | Tunjangan |
Uang Makan | Jumlah | Potongan | Diterima | Status, dan pop up Rincian Upah dengan keterangan tiap baris.

- `GET /employees/{id}/payroll-history`
  - `employee` tambah `base_salary`, `daily_rate`, `work_days` (HKE aktif), `cost_center_code`, `sub_unit: { id, name }`,
    `bank.account_holder` (nama pemilik rekening).
  - Tiap item tambah `base_pay` (gaji upah), `overtime_minutes` (reguler + DW), `allowance` (tunjangan operasional & jabatan +
    insentif/premi), `meal_allowance`. Angka rupiah tetap null tanpa `upah.kelola`.
  - `summary` tambah `total_overtime_minutes`, `total_present_days`.
- `GET /employees/{id}/payroll-history/{period}`
  - Tiap baris `earnings` / `deductions` tambah `note` opsional, mis. Gaji Upah "24 hari × Rp95.000", Lembur Reguler "3 jam",
    Uang Makan "24 hari K × Rp15.000".
  - `wage_info` tambah `active_days`, `calendar_days` ("aktif 31 dari 31 hari"); tambah `locked_at` (ISO, null bila draf),
    `payroll_group_name`, `cost_center_code`, `bank: { name, account_masked, account_holder }`.
- **BARU** `GET /employees/{id}/payroll-history/export?month_from=&month_to=&format=xlsx` — tabel per bulan seperti layar
  (tombol Ekspor di kepala halaman & kartu Daftar Upah per Periode). Nama file "Riwayat Upah {nama} YYYY-MM sd YYYY-MM.xlsx".
  Hak `karyawan.lihat` + `upah.kelola`.

## Bagian G: Lokasi Absen (perubahan `/attendance-locations`) [dipakai FE]

**Ambang "Lokasi Perlu Ditinjau" = pengaturan backend** (keputusan pemilik), nilai awal: di luar area > **2%** absen bulan
ini; tidak dipakai absen **30 hari**; belum punya regu; rata-rata akurasi GPS lebih buruk dari **50 m**. Hanya lokasi AKTIF yang
bisa perlu ditinjau.

- **`GET /attendance-locations/{id}` (BARU, WAJIB)** — sekarang hanya ada PUT/DELETE, jadi halaman Edit Lokasi dan pop up
  "Lihat di Peta" gagal 405. FE memakai cadangan (ambil dari daftar) sampai endpoint ini ada. Isinya = item daftar + `recent_events:
  [{ latitude, longitude, inside }]` (maks. 20 absen mobile terbaru bulan ini yang memakai lokasi ini; untuk pin di peta).
- `GET /attendance-locations` item tambah:
  ```json
  {
    "events_this_month": 1284,
    "outside_area_this_month": { "count": 21, "rate": 1.6 },
    "needs_review": false,
    "review_reasons": [],
    "last_used_at": "2026-11-22T07:10:00+07:00",
    "updated_at": "2026-11-12T09:00:00+07:00",
    "updated_by": "Superadmin"
  }
  ```
  `review_reasons` ⊂ `outside_over_threshold | unused_30_days | without_group | low_accuracy`. `rate` dalam persen (1 desimal).
- `GET /attendance-locations/summary` — field lama TETAP, ditambah:
  ```json
  {
    "by_sub_unit": [{ "id": "uuid", "name": "Kebun Kertamanah", "active": 5 }],
    "work_groups": { "without_location": 2, "employees_covered": 172, "employees_uncovered": 14, "avg_locations_per_group": 1.4 },
    "area": { "inside": 6326, "outside": 156, "inside_rate": 97.6, "avg_accuracy_m": 18, "avg_distance_m": 34 },
    "needs_review": { "total": 3, "outside_over_threshold": 1, "unused_30_days": 1, "without_group": 1, "low_accuracy": 0 },
    "review_thresholds": { "outside_rate": 2, "unused_days": 30, "accuracy_m": 50 }
  }
  ```
  `by_sub_unit` = lokasi aktif per subunit (terbanyak dulu). `employees_covered` = anggota aktif regu yang punya ≥1 lokasi aktif.
  `area` = absen mobile bulan ini; jarak = jarak ke titik lokasi terdekat. `needs_review.total` = jumlah lokasi unik.
- Nonaktifkan / aktifkan dari menu tabel memakai `PUT /attendance-locations/{id}` dengan isian lengkap + `is_active`. Hapus tetap
  422 bila sudah pernah dipakai absen; FE lalu menawarkan Nonaktifkan.
- `PUT` mengisi `updated_at` / `updated_by`; audit log `lokasi_absen` tetap.

## Bagian H: Unggah Lembur dipisah dari Unggah Absensi

Halaman Unggah Absensi kini hanya Daftar Hadir; Lembur Reguler dan Lembur DW pindah ke halaman Unggah Lembur. Endpoint lama
(`/attendance-imports`, `/overtime-entries`, `/dw-overtime-*`) tetap, dan tidak ada perubahan kontrak.
`GET /attendance-imports/template?type=` tetap menerima `lembur_reguler|lembur_dw` (kini dipanggil dari halaman baru).

## Bagian I: Slip di Aplikasi, Akun & Perangkat, audit log

- `GET /payslips` item memakai `employee` Bagian A + `{ payroll_group_name, net_pay, bank: { name, account_masked }, status,
  published_at, opened_at, downloaded_at }`. `GET /payslips/summary` tetap.
- **Akun & Perangkat [dipakai FE]**
  - `GET /mobile-accounts` dan `GET /mobile-accounts/{user}`: `employee` memakai bentuk Bagian A (wajib ada
    `placement_object_name`, `sub_unit: { id, name }`). Selama belum, FE masih menerima bentuk lama (`sub_unit_name`) lewat
    penyesuai `src/lib/employee-identity.ts`. Kolom "Kemampuan" tidak ditampilkan lagi (`capabilities` boleh tetap dikirim).
  - `GET /mobile-accounts/summary` — field lama TETAP, ditambah (semuanya untuk cakupan user, Admin Sub Unit = sub unitnya):
    ```json
    {
      "active_by_status": [{ "label": "Karyawan Casual", "count": 301 }],
      "inactive_accounts": 6,
      "casual": { "total": 322, "ready": 284, "never_logged_in": 17, "without_account": 21, "in_groups_without_location": 14 },
      "devices": { "android_14_plus": 198, "android_11_13": 121, "android_10_below": 12, "outdated_app": 23,
                   "min_app_version": "1.0.3", "changed_this_month": 9 },
      "needs_help": { "total": 26, "not_logged_in_7_days": 14, "awaiting_device": 5, "pending_events": 4 }
    }
    ```
    `active_by_status` = akun berstatus `active` (aktif DAN HP terikat) per status kepegawaian, terbanyak dulu; `label: null` =
    karyawan tanpa status kepegawaian (backend c55789d). Jumlahnya TIDAK sama dengan `active_accounts` (semua akun `is_active`,
    termasuk yang belum pernah login); selisihnya = `never_logged_in` + menunggu HP baru, dan FE menampilkannya terpisah. `casual.ready` = Casual aktif dengan akun
    `active` DAN HP terikat. `in_groups_without_location` = Casual yang regunya (hari ini) tidak punya lokasi absen aktif.
    Versi Android dari `os_version` perangkat terikat. `outdated_app` = `app_version` < `min_app_version`; **`min_app_version`
    adalah pengaturan backend** (keputusan pemilik, awal `1.0.3`). `changed_this_month` = jumlah akun dengan riwayat
    `device_unbound` sejak tanggal 1 bulan ini. `needs_help.total` = jumlah akun unik dari tiga rincian (akun dibuat > 7 hari lalu
    tetapi belum pernah login; menunggu HP baru; ada absen tertunda di HP). Baris "Minta Reset Kata Sandi" di desain DIBUANG
    (aplikasi mobile belum punya fitur minta reset).
  - `GET /mobile-accounts/export` (BARU) — file Excel daftar Akun & Perangkat dengan kolom sama seperti tabel web (Karyawan, NIK,
    No. Registrasi, Email, Username, Jabatan, Subunit, Objek Penempatan, Status, Perangkat Terikat, Status Akun), cakupan sesuai
    user, nama file dari backend. Hak: `akun-mobile.lihat`.
  - Detail akun: `month_summary` tidak dipakai lagi oleh web (boleh tetap dikirim).
- Entitas audit baru: `lembur` (approved, adjusted, rejected), `absen_manual` (created, cancelled). Tambahkan ke enum entity type &
  label. Label peran pelaku di audit log mengikuti Keputusan no. 1.
- Test minimal: hak akses per peran & cakupan sub unit; Admin Sub Unit ditolak 403 saat menyesuaikan lembur; hitung biaya sesuai
  pengaturan (ubah pengali → biaya ikut berubah); jam selesai > absen pulang ditolak 422; approve membuat `OvertimeEntry` dengan jam
  disetujui; Rekap Lembur tidak menghitung menunggu/ditolak; absen manual mengisi dan batal menghitung ulang `attendance_days`.


### Tambahan I2 (24 Nov, tab Slip di Aplikasi di Daftar Upah, tahap J) [dipakai FE]

- `GET /payslips` terima saringan `status` (`published|opened|downloaded|no_account`, banyak nilai boleh) dan `per_page=all`
  (FE menyaring di browser; satu periode = ratusan baris). Item tetap memakai `employee` Bagian A.
- `POST /payslips/{period}/notify` terima `employee_ids[]` opsional (ikon lonceng per baris = kirim ulang ke satu karyawan).
  Tanpa `employee_ids` = perilaku lama (semua yang belum membuka). Balas `{ notified }`.
- **BARU** `GET /payslips/{period}/{employee}/pdf` (web admin, `upah.kelola`) — PDF slip yang sama dengan yang diunduh karyawan
  di aplikasi; untuk tombol Unduh PDF di pop up Rincian Upah & sheet Pratinjau Slip. 404 bila slip belum terbit.

## Bagian L: Regu Kerja (anggota) [dipakai FE]

Desain v2 "Regu Kerja – Detail": tabel Anggota berkolom Karyawan | Status Kepegawaian | Shift Hari Ini | Status | Aksi. Shift Hari
Ini dihitung FE dari pola & rotasi (sama dengan pratinjau rotasi), jadi tidak perlu endpoint baru.

- `GET /work-groups` dan `GET /work-groups/{id}`: tiap `members[].employee` tambah `employment_status` (mis. "Karyawan Casual",
  status kepegawaian saat ini; null bila tidak ada). Field lain tetap. Selama belum ada, kolom tampil "-".

## Bagian M: Nama URL API mengikuti nama fitur (FINAL dari backend 146b3e8: `/self-service-settings` -> `/request-settings`; `/leave-recap`, `/overtime-entries`, `/flagged-attendances` tetap)

Owner (26 Nov): alamat halaman web sudah diganti mengikuti nama fitur (mis. `absensi-mobile/bertanda` -> `rekap-daftar-hadir`).
Sekarang URL API backend dan URL BFF web (`/api/...`, yang meniru path backend 1:1) juga harus relevan dengan fiturnya.
Gaya tetap REST bahasa Inggris, jamak, kebab-case. Yang sudah sesuai TIDAK diubah (mis. `employees`, `shifts`, `holidays`,
`work-groups`, `attendance-locations`, `attendance-imports`, `overtime-requests`, `overtime-recap`, `payslips`, `mobile-accounts`).

Usulan FE (backend silakan koreksi / tambah endpoint lain yang menurut backend tidak relevan):

| Fitur (menu web) | Path sekarang | Usulan |
|---|---|---|
| Approval Izin/Cuti | `/self-service-requests/*` | `/leave-requests/*` |
| Pengaturan Pengajuan > Aturan Pengajuan | `/self-service-settings` | `/leave-request-settings` |
| Rekap Izin & Cuti | `/leave-recap` | `/leave-requests/recap` (atau tetap) |
| Penambahan Karyawan | `/employee-activations/*` | `/employee-additions/*` |
| Penonaktifan Karyawan | `/employee-terminations/*` | `/employee-deactivations/*` |
| Mutasi & Penempatan | `/transfers/*` | `/employee-transfers/*` |
| Unggah Lembur | `/overtime-entries/*` | `/overtime-imports/*` (sepasang dengan `attendance-imports`) |
| Jabatan Karyawan | `/position-assignments/*` | `/employee-positions/*` |
| Rekap Daftar Hadir (tab Absen Bertanda) | `/flagged-attendances/*` | tetap, atau `/attendance-records/flagged/*` |
| Manajemen Role | `/users/*` | tetap, atau `/admin-accounts/*` |

Urutan supaya tidak putus:
1. Backend membalas daftar FINAL (lama -> baru), termasuk sub-path (`/summary`, `/export`, `/{id}/cancel`, dst.) dan nama izin RBAC
   bila ikut berubah.
2. Backend menambah path baru sebagai ALIAS (path lama tetap jalan), lalu memberi tahu FE.
3. FE mengganti folder BFF `src/app/api/<lama>` -> `src/app/api/<baru>` + target `forward()` + repository, lalu menguji.
4. FE memberi tahu backend; baru path lama boleh dihapus (tanpa redirect).

---

## Bagian N: Rekap Lembur harus sama dengan lembur di Daftar Upah

Owner (27 Nov): Daftar Upah Oktober 2026 menampilkan uang lembur, tetapi Rekap Lembur Oktober kosong. Datanya harus sinkron.

Penyebab (dibaca FE dari kode backend, mohon dicek):
- `App\Services\SelfService\OvertimeRecap::rows()` hanya membaca `SelfServiceRequest` lembur berstatus disetujui (Approval Lembur).
- Daftar Upah (`PayrollCalculator`, `EmployeePayrollHistory::overtimeMinutes()`) membaca tabel `overtime_entries` dari SEMUA sumber
  (`OvertimeSource`: `import_excel`, `manual`, `rekomendasi_sistem`, `mobile`). Lembur Oktober di data dev berasal dari Unggah Lembur (Excel),
  jadi tidak pernah muncul di Rekap Lembur.
- Rupiahnya juga beda rumus: rekap memakai `OvertimeCost` (tarif per jam × pengali), Daftar Upah memakai `DwPay::payForEntries($scheme, ...)`.

Yang diminta (endpoint tetap: `GET /overtime-recap`, `/overtime-recap/summary`, `/overtime-recap/{employee}`, ekspor keduanya):
1. Sumber data rekap = `overtime_entries` pada rentang tanggal (semua `source`), sama persis dengan baris yang dibayar Daftar Upah.
   Entri yang punya pengajuan (`self_service_requests.overtime_entry_id`) mengambil info pengajuannya (jam diajukan, atasan, verifikator,
   disesuaikan). Pengajuan disetujui yang belum punya entri: mohon dijelaskan apakah mungkin terjadi; bila mungkin, tetap ikut dihitung
   supaya tidak hilang dari rekap.
2. `total_cost` / `cost` per baris = rupiah yang SAMA dengan Daftar Upah (rumus Daftar Upah). Syarat penerimaan: untuk satu karyawan dan
   satu bulan penuh, `total_cost` Rekap Lembur = `overtime_pay` (reguler + DW) Daftar Upah, dan menit lembur sama dengan menit di Daftar Upah.
   Bila rumus per baris tidak bisa dipecah persis (mis. dibayar per tanggal), jelaskan cara pembagiannya.
3. Baris tanpa pengajuan: `requested` = `approved` = jam di entri, `is_adjusted: false`, `approved_by: null`, `supervisor: null`,
   `calculation` boleh null bila rumusnya tidak berbentuk tarif × pengali.
4. Tambahan field per item di `GET /overtime-recap/{employee}` (dan kolom di ekspor per tanggal):
   `source: "mobile" | "import_excel" | "manual" | "rekomendasi_sistem"`, `overtime_type: "reguler" | "dw"`.
   `id` boleh id entri lembur (FE hanya memakainya sebagai key baris).
5. `summary.pending` (pengajuan menunggu) tetap dari pengajuan, tidak berubah. `payroll_status` per karyawan tetap
   (locked / included / not_included); baris tanpa pengajuan otomatis `included`.
6. Ringkasan (`/summary`: total, per minggu, per sub unit, per status karyawan, periode sebelumnya) ikut memakai sumber yang sama.

FE sudah siap (tanpa menunggu): kolom "Disetujui Oleh" di Rincian Karyawan menampilkan "Unggah Lembur (Excel)" / "Input manual" /
"Rekomendasi sistem (DW)" + "Tanpa pengajuan" bila `source` bukan `mobile`. Field lain tidak berubah bentuk.
Setelah selesai, kabari FE (commit + angka uji, mis. satu karyawan Oktober: rekap vs Daftar Upah).

---

## Catatan untuk front end (diisi selama pengerjaan)

| Bagian | Status FE | Route handler & mock |
|---|---|---|
| A. Kolom identitas seragam | belum | – |
| B. Approval Izin/Cuti | selesai (tahap F, 24 Nov; diuji dengan backend, approval massal belum diuji karena tidak ada data Menunggu Verifikasi) | `api/self-service-requests/*` (+ `export`), `mock/mobile/request-mock.ts` |
| C. Approval Lembur | selesai (tahap G, 24 Nov; daftar & detail diuji dengan backend; Sesuaikan/Setujui/Tolak belum diuji karena tidak ada data Menunggu Verifikasi) | `api/overtime-requests/*` (+ `export`, `reject-bulk`), `mock/mobile/overtime-request-mock.ts` |
| D. Rekap Lembur | selesai (tahap I, 24 Nov; diuji dengan backend: daftar, kartu, rincian, ekspor rekap 200).; PDF 204 ternyata diambil alih Internet Download Manager di browser, bukan bug backend | `api/overtime-recap/*` (+ `[employee]/export`), `mock/mobile/overtime-recap-mock.ts` |
| E. Rekap Daftar Hadir, Mood, absen manual | E1, E2, E3 selesai (23 Nov, diuji dengan backend) | `api/attendance-records/*`, `api/manual-attendances/*`, `mock/mobile/attendance-record-mock.ts`, `mock/mobile/manual-attendance-mock.ts` |
| F. Riwayat absensi & upah | Absensi selesai (24 Nov, Detail Absensi Karyawan + Ekspor + kartu Lembur); Upah selesai (tahap J3, Detail Upah Karyawan + Rincian + Ekspor, diuji dengan backend) | `api/employees/[id]/attendance-calendar`, `api/employees/[id]/attendance-records(/[date])`, `mock/mobile/employee-attendance-mock.ts` |
| G. Lokasi Absen | selesai (23 Nov); cadangan GET detail 405 di repository | `mock/mobile/location-mock.ts` |
| H. Unggah Lembur | selesai (tahap J1, 24 Nov; tanpa perubahan kontrak) | – (memakai route lama) |
| I. Slip, Akun & Perangkat, audit | Akun & Perangkat selesai (23 Nov); tab Slip di Aplikasi selesai (tahap J2, 24 Nov; tabel belum terlihat karena tidak ada periode dikunci di data dev); label peran & "Menunggu Verifikasi" | `api/mobile-accounts/export`, `mock/mobile/account-mock.ts`, `mock/employee-identity-mock.ts` |
| L. Regu Kerja (anggota) | selesai (tahap L, 25 Nov; `members[].employee.employment_status` dari backend 93aa8e0, diuji dengan backend) | – (memakai route lama) |
| M. Nama URL API & BFF | selesai (26 Nov): daftar final backend 146b3e8 (`leave-requests`, `request-settings`, `employee-additions`, `employee-deactivations`, `employee-transfers`, `employee-positions`, `admin-accounts`); folder BFF diganti, BFF lama dihapus, diuji 200 | `api/<baru>/*` |
| N. Rekap Lembur = Daftar Upah | selesai (27 Nov, backend 354f232): diuji Oktober 2026 total Rp99.213.200 / 214 karyawan; rincian ASEP SOPANDI 13 baris Rp954.400 dengan sumber Rekomendasi DW / Unggah Lembur | – (memakai route `api/overtime-recap/*`) |
