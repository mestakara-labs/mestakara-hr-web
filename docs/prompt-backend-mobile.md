# Prompt untuk Tim Backend: Fitur Penunjang Aplikasi Mobile (Tahap 1 & 2)

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end web (18 November 2026) sebagai kontrak untuk web admin. Front end akan menyesuaikan diri dengan kontrak
> akhir yang benar-benar dibuat backend. Acuan desain: `design/hr-web-admin.figcraft` (page 04 dan 05, serta bagian "Baru" di
> page 01–03 dan 06). Acuan PRD: `design/PRD-Aplikasi-Absensi-Mobile-v0.3.docx` (bagian 8 dan 9).

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR). Tugasnya membangun semua fitur server untuk aplikasi
mobile karyawan, sekaligus endpoint web admin yang mengelolanya. Ada dua sisi:

- **API mobile** `/api/v1/mobile/*`: kontraknya SUDAH ADA di `apps/mestakara-hr/mobile/docs/API-MOBILE.md`, dan bentuk JSON
  persisnya ada di `apps/mestakara-hr/mobile/lib/mock/mock_<fitur>.dart`. Aplikasi mobile sudah jadi dan memakai mockup itu.
  Ikuti bentuk itu, KECUALI yang diubah di bagian "Keputusan" di bawah.
- **API web admin** (prefix `/api` seperti endpoint web yang sudah ada): kontraknya di dokumen ini.

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada:
   Controller → Request → Service → Resource, Enum di `app/Enums`, RBAC lewat `App\Enums\Ability` + middleware `can:` dan `sub-unit`.
2. Buat rencana kerja per bagian dulu dan minta konfirmasi pemilik sebelum mengubah file. Kerjakan berurutan A → G.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Jangan menambah dependency tanpa persetujuan.
5. Respons web tetap `{ success, message, data, errors? }`, field snake_case, daftar berhalaman `{ items, meta: { current_page,
   per_page, total, last_page } }` seperti `/audit-logs`. Respons mobile mengikuti `API-MOBILE.md` (`{ data, meta }`).
6. Semua perubahan oleh admin web masuk audit log (pola yang sudah ada), kecuali yang disebut lain.
7. Di akhir, tulis ringkasan kontrak API final (field, kode status, kode error) untuk front end web dan untuk tim mobile.

## Keputusan pemilik (berlaku untuk seluruh dokumen)

Keputusan PRD 9.1 tetap berlaku. Keputusan baru untuk PRD 9.2 dan desain:

1. **Satu akun per karyawan** di tabel `users`. Akses web ditentukan `role` (Admin SDM / Admin Sub Unit); akun tanpa `role` = hanya
   aplikasi mobile (login web ditolak 403 "Akun ini tidak punya akses web."). Kemampuan mobile dihitung dari status kepegawaian &
   relasi jabatan saat login (PRD 9.1), bukan disimpan. Pengenal login: email, NIK, No. Registrasi, username; semua unik di antara
   semua akun, tanpa membedakan huruf besar/kecil. Email, NIK, No. Registrasi disalin dari `employees` dan ikut berubah (observer).
2. **Karyawan Casual TIDAK punya saldo/hak cuti.** Mereka tetap bisa mengajukan izin dan cuti; yang dicatat hanya akumulasinya
   (berapa hari per jenis per tahun), karena Casual dibayar per hari kerja. Tidak ada `annual_quota` / `annual_remaining`.
   → `GET /mobile/leave-summary` diubah: lihat Bagian F.
3. Layanan mandiri tahap 2 dibuka untuk **Karyawan Casual** dulu (bisa diperluas lewat pengaturan, Bagian F).
4. Batas awal: pengajuan cuti paling lambat **H-3**; pencatatan lembur paling lambat **H+2**. Keduanya pengaturan, bukan konstanta.
5. Slip upah **tidak** disimpan di HP untuk offline (pengaturan, bawaan mati).
6. Atasan **belum** boleh melihat rekap mood timnya.
7. Curhat berstatus "Perlu Tindak Lanjut" ditangani Admin SDM, batas **2 hari kerja** (`due_at`).
8. Curhat disimpan **1 tahun**, lalu dianonimkan (tautan ke karyawan & atasan dihapus, isi tetap untuk statistik). Job terjadwal.
9. Curhat anonim disimpan TANPA `user_id`/`employee_id` dan tanpa tautan pelacak; waktunya disimpan kasar (tanggal + bagian hari:
   pagi/siang/sore/malam). Sub unit boleh disimpan (untuk rekap), regu tidak.

## Hak akses (tambah ke `App\Enums\Ability` dan matriks peran)

| Ability | Admin SDM | Admin Sub Unit | Dipakai untuk |
|---|---|---|---|
| `lokasi-absen.kelola` | ✓ | – | master Lokasi Absen |
| `akun-mobile.lihat` | ✓ | ✓ (karyawan sub unitnya) | daftar & detail Akun & Perangkat |
| `akun-mobile.bantu` | ✓ | ✓ (karyawan sub unitnya) | reset kata sandi, lepas ikatan HP, cabut token |
| `akun-mobile.kelola` | ✓ | – | buat akun (satu/massal), ubah username, aktif/nonaktif |
| `absen-bertanda.tinjau` | ✓ | ✓ (sub unit pada tanggal absen) | Absen Bertanda |
| `mood.lihat` | ✓ | – | Mood & Curhat (isi curhat hanya Admin SDM) |
| `pengajuan.verifikasi` | ✓ | – | Verifikasi Pengajuan |
| `layanan-mandiri.atur` | ✓ | – | Jenis Izin & Cuti, Aturan Pengajuan, Slip Upah di Aplikasi, Rekap Izin & Cuti |

Memilih lokasi absen untuk regu memakai `regu.kelola` yang sudah ada (Admin Sub Unit hanya untuk regu sub unitnya, dan hanya
boleh memilih lokasi yang aktif). Cakupan sub unit mengikuti aturan RBAC yang sudah ada (data historis = sub unit pada tanggal kejadian).

---

## Bagian A: Akun karyawan, perangkat, dan auth mobile

### Skema
- `users`: tambah `username` (nullable, unik case-insensitive, minimal satu huruf, tanpa spasi), `registration_number` (salinan),
  `role` boleh null (akun mobile saja). `employee_id` wajib untuk akun mobile.
- `user_devices`: `user_id`, `device_id`, `name`, `platform`, `os_version`, `app_version`, `bound_at`, `unbound_at`,
  `unbound_reason`, `unbound_by`, `last_seen_at`, `pending_events_count`, `pending_reported_at`. Satu akun satu perangkat aktif.
- Refresh token terikat `device_id`, diganti setiap dipakai dengan masa tenggang (PRD 9.1). Access token 1 jam, sliding 30 hari.
- `user_account_events` (riwayat akun): `created`, `first_login_bound`, `password_reset`, `device_unbound`, `tokens_revoked`,
  `activated`, `deactivated`, `username_changed`; dengan `actor_id`, `device_name`, `created_at`.

### API mobile
Semua endpoint auth di `API-MOBILE.md` (`login`, `refresh`, `logout`, `me`, `change-password`). Tambahan kecil: aplikasi
mengirim header `X-Pending-Events: <jumlah antrean absen di HP>` di setiap request; server menyimpannya ke `user_devices`
(`pending_events_count`, `pending_reported_at`, `last_seen_at`). Ini satu-satunya cara web tahu "absen tertunda di HP".

### API web admin
- `GET /mobile-accounts` — satu baris per KARYAWAN (termasuk yang belum punya akun). Query: `search` (nama/NIK/No. Reg/email/
  username), `filter` (`casual_without_account` | `never_logged_in` | `has_pending_events` | `inactive`), `employment_status`,
  `sub_unit_id`, `capability` (`clock_self` | `clock_subordinates` | `approve`), `page`, `per_page`. Item:
  ```json
  {
    "employee": { "id": "uuid", "name": "...", "nik": "...", "registration_number": "...", "employment_status": "Karyawan Casual",
                  "position_title": "Pemetik Teh", "sub_unit_name": "Kebun Kertamanah" },
    "account": { "id": "uuid", "email": "...", "username": "...", "status": "active|never_logged_in|awaiting_device|inactive",
                 "last_login_at": "ISO|null" } ,
    "capabilities": { "clock_self": true, "clock_subordinates": true, "subordinate_count": 18, "approve": true, "self_service": true },
    "device": { "name": "Xiaomi Redmi 13C", "bound_at": "ISO", "last_seen_at": "ISO" },
    "last_unbound": { "device_name": "...", "unbound_at": "ISO" },
    "pending_events": { "count": 2, "reported_at": "ISO" }
  }
  ```
  `account`, `device`, `last_unbound`, `pending_events` boleh null. `awaiting_device` = ikatan dilepas, belum login lagi.
- `GET /mobile-accounts/summary` — `{ active_accounts, active_employees, casual_without_account, bound_devices,
  never_logged_in, pending_events: { count, devices } }`.
- `GET /mobile-accounts/{user}` — item di atas + `device` lengkap (`platform`, `os_version`, `app_version`, `device_id` disamarkan),
  `tokens` (`refresh_expires_at`), `history` (dari `user_account_events`, terbaru dulu), `month_summary` (`present_days`,
  `late_minutes`, `outside_area_count`, `subordinate_events_recorded`), `cached_locations_count` (jumlah lokasi regu aktif).
- `POST /mobile-accounts` (`akun-mobile.kelola`) — `{ employee_id, username?, password }`. 422 bila karyawan nonaktif, sudah punya
  akun, atau tidak ada satu pun pengenal (email/NIK/No. Reg/username).
- `POST /mobile-accounts/bulk` (`akun-mobile.kelola`) — `{ employee_ids: [] }`; kata sandi acak per akun. Respons memuat
  `[{ employee_id, name, login_hint, password }]` SEKALI (untuk dicetak/diunduh), plus daftar yang gagal beserta alasannya.
- `PUT /mobile-accounts/{user}` (`akun-mobile.kelola`) — `{ username }`.
- `POST /mobile-accounts/{user}/reset-password` (`akun-mobile.bantu`) — `{ password }`. Otomatis melepas ikatan HP dan mencabut
  semua token (PRD).
- `POST /mobile-accounts/{user}/unbind-device` (`akun-mobile.bantu`) — `{ reason }` (pilihan: HP rusak / ganti HP / HP hilang /
  lainnya + teks). Cabut token juga. Respons memuat `pending_events` terakhir agar web bisa memperingatkan.
- `POST /mobile-accounts/{user}/revoke-tokens` (`akun-mobile.bantu`).
- Aktif/nonaktif memakai `POST /users/{id}/activate|deactivate` yang sudah ada (izin `akun-mobile.kelola` juga boleh untuk akun
  tanpa `role`).
- `GET /users` (Manajemen Akun web) hanya menampilkan akun yang punya `role`. Saat membuat akun web untuk karyawan yang sudah punya
  akun mobile, akun yang sama diberi `role` (bukan akun baru).
- Resource karyawan (`/employees` daftar & profil): tambah `mobile_account: { id, status, device_name } | null`.
- Penonaktifan karyawan (usulan berlaku) menonaktifkan akunnya dan mencabut token — pastikan juga berlaku untuk akun mobile.

---

## Bagian B: Lokasi Absen dan lokasi per regu

### Skema
- `attendance_locations`: `name`, `sub_unit_id` (bantu pencarian saja), `latitude`, `longitude` (decimal 10,7), `radius_m`
  (10–2000), `is_active`, `notes`.
- `work_group_locations` (pivot banyak-ke-banyak).

### API web admin
- `GET /attendance-locations` — query `search`, `status` (`active|inactive`), `sub_unit_id`, `page`. Item: `{ id, name, sub_unit
  {id,name}, latitude, longitude, radius_m, is_active, notes, work_groups: [{id,name}], work_groups_count }`.
  Untuk peta, `per_page=all` boleh mengembalikan semua.
- `GET /attendance-locations/summary` — `{ active, inactive, work_groups_with_location, work_groups_total,
  mobile_events_this_month, casual_employees, outside_area: { count, rate } }`.
- `POST /attendance-locations`, `PUT /attendance-locations/{id}` (`lokasi-absen.kelola`) — `{ name, sub_unit_id, latitude,
  longitude, radius_m, is_active, notes, work_group_ids: [] }`.
- `DELETE /attendance-locations/{id}` — hanya bila belum pernah dipakai absen; selain itu 422 (arahkan ke nonaktifkan).
- Lokasi nonaktif tidak dikirim ke HP (`GET /mobile/work-locations`) dan tidak dipakai pengecekan area; riwayat tetap.
- Regu: `POST/PUT /work-groups` menerima `location_ids: []`; resource regu memuat `locations: [{ id, name, latitude, longitude,
  radius_m, is_active }]`.
- `GET /work-groups/{id}/mobile-stats?month=YYYY-MM` — `{ events_count, outside_area_count, outside_area_rate, casual_members,
  members_total, members_with_account }`.

---

## Bagian C: Absen mobile dan Absen Bertanda

### Penerimaan absen (API mobile)
Ikuti PRD bagian 8 dan `API-MOBILE.md` (`POST /mobile/attendance-events`, `/mobile/subordinate-attendance-events`): idempoten per
`id`, cocokkan jadwal & jendela shift, aturan jarak `(jarak − akurasi) ≤ radius` untuk salah satu lokasi regu, blokir integritas
buruk, hitung ulang `attendance_days` lewat `AttendanceDayService` dengan sumber `mobile` / `supervisor`. Absen offline diterima
sampai periode upah dikunci; setelahnya ditolak `period_locked` TETAPI tetap disimpan sebagai catatan bertanda (untuk diarahkan ke
koreksi manual). Simpan: `device_time`, `received_at`, `time_source` (`server` untuk online, `device` untuk offline), koordinat,
akurasi, lokasi terdekat + jarak + jarak efektif, perangkat, integritas, pencatat (atasan), mode (`regular|field_duty`).

### Tanda (dihitung server, disimpan)
`outside_area`, `offline`, `by_supervisor`, `field_duty` (tahap 2), `rejected_period_locked`.

### Status tinjauan
`pending` (Perlu Ditinjau), `reviewed` (Diterima), `corrected` (otomatis bila hari itu dikoreksi manual setelah absen ini),
`needs_correction` (Arahkan Koreksi; otomatis untuk `rejected_period_locked`), `awaiting_supervisor` (dinas luar tahap 2).
Absen tanpa tanda tidak masuk daftar. Absen `by_supervisor` & `offline` yang di dalam area langsung `reviewed`? → TIDAK; biarkan
`pending` kecuali pemilik memutuskan lain (tanyakan saat rencana).

### API web admin
- `GET /flagged-attendances` — query `period` (YYYY-MM), `flags[]`, `review_status`, `sub_unit_id`, `work_group_id`, `search`,
  `sort` (`date`), `page`. Item:
  ```json
  {
    "id": "uuid", "employee": { "id", "name", "nik" }, "work_group": { "id", "name" } ,
    "date": "2026-11-03", "event_type": "clock_in|clock_out", "shift": { "name", "start", "end" },
    "occurred_at": "ISO", "time_source": "server|device", "received_at": "ISO", "sync_delay_minutes": 169,
    "location": { "name": "Blok Teh 12", "latitude", "longitude", "radius_m", "distance_m": 312, "accuracy_m": 18,
                  "effective_distance_m": 294, "event_latitude", "event_longitude" },
    "flags": ["outside_area", "offline"], "recorded_by": { "id", "name" },
    "device_name": "Samsung Galaxy A15", "integrity": { "rooted": false, "emulator": false, "mocked_location": false },
    "mood": "lelah", "field_duty": { "destination", "agenda", "party", "estimated_end", "letter_number" },
    "review": { "status": "pending", "note": null, "reviewed_by": null, "reviewed_at": null }
  }
  ```
  `location` untuk absen oleh atasan / dinas luar hanya berisi koordinat (tanpa cek area). Isi curhat TIDAK pernah ikut di sini.
- `GET /flagged-attendances/summary?period=` — jumlah per tanda + belum ditinjau, rata-rata jeda sinkron offline, jumlah atasan
  pencatat.
- `POST /flagged-attendances/review` — `{ ids: [], note? }` → `reviewed`. 422 untuk yang `needs_correction`.
- Tinjauan tidak masuk audit log umum (data absensi), cukup kolom `reviewed_by/at` di baris.

---

## Bagian D: Mood & Curhat

### Skema
Mood disimpan di absen sendiri (opsional). Curhat di tabel terpisah `wellbeing_notes`: `attendance_event_id` (null untuk anonim),
`employee_id` (null untuk anonim), `sub_unit_id`, `event_type`, `mood`, `text` (≤ 500), `tags` (json, pilihan cepat dari aplikasi),
`is_anonymous`, `received_date`, `received_part_of_day`, `received_at` (null untuk anonim), `status` (`new|read|needs_follow_up|
done`), `follow_up_owner_id`, `follow_up_note`, `due_at`, `anonymized_at`. Log akses: `wellbeing_note_access_logs`
(`note_id`, `user_id`, `action`: `opened|status_changed|note_changed`, `created_at`). Kiriman ulang absen dengan id yang sama tidak
membuat curhat ganda. Nilai mood: `senang|semangat|biasa|lelah|stres` (lihat `mobile/lib/features/wellbeing`).

### API web admin (`mood.lihat`)
- `GET /wellbeing/summary` — query `from`, `to`, `sub_unit_id`, `event_type` (`all|clock_in|clock_out`). Data:
  `{ events_total, events_with_mood, dominant: { mood, share, change_vs_previous }, notes: { total, anonymous, named },
  needs_follow_up: { count, wants_supervisor_talk }, daily: [{ date, counts: { senang, semangat, biasa, lelah, stres } }],
  by_work_group: [{ work_group: {id,name}, sub_unit_name, total, tired_stress_rate }] }`.
- `GET /wellbeing/notes` — query `from`, `to`, `status`, `mood`, `tag`, `anonymous` (bool), `sub_unit_id`, `search` (isi), `page`.
  Item: `{ id, received: { date, part_of_day, time: "HH:mm"|null }, event_type, employee: { id, name, work_group_name } | null,
  mood, text, tags, is_anonymous, status, due_at }`. Membuka DAFTAR tidak dicatat; membuka DETAIL dicatat.
- `GET /wellbeing/notes/{id}` — item + `follow_up_owner {id,name}`, `follow_up_note`, `access_logs: [{ user_name, action,
  created_at }]`. Mencatat `opened`; status `new` → `read` otomatis.
- `PATCH /wellbeing/notes/{id}` — `{ status, follow_up_owner_id?, follow_up_note? }`. `needs_follow_up` mengisi `due_at` = 2 hari
  kerja (pakai hari libur yang ada). Dicatat di log akses (bukan audit log umum).
- Job harian: anonimkan curhat berumur > 1 tahun.

---

## Bagian E: Dasbor

Tambah di respons dasbor yang sudah ada (ikut cakupan sub unit): `mobile: { events_this_month, casual_employees,
self_clock_rate, flagged_unreviewed, casual_without_account, pending_verifications, mood_distribution: { senang, ... } }`.
`mood_distribution` hanya untuk yang punya `mood.lihat`; `pending_verifications` hanya untuk `pengajuan.verifikasi`.

---

## Bagian F: Tahap 2 — Layanan mandiri & persetujuan

### F1. Jenis Izin & Cuti (`layanan-mandiri.atur`)
- `leave_types`: `group` (`permit|leave`), `name`, `attendance_code` (kode kehadiran yang sudah ada, mis. C, S, I, K),
  `unit` (`day|workday|hour`), `attachment_rule` (`none|optional|required|required_over_days`), `attachment_over_days`,
  `is_active`, `sort_order`. TIDAK ada "potong saldo".
- `GET/POST /leave-types`, `PUT /leave-types/{id}`, `DELETE` hanya bila belum dipakai. Seed: Cuti Tahunan (C, hari kerja),
  Sakit (S, hari, wajib lampiran > 1 hari), Keperluan Keluarga (I), Datang Terlambat / Pulang Cepat / Keluar Kantor (K, jam),
  Cuti Melahirkan (C, hari kalender, nonaktif).
- `GET /mobile/leave-types` (tambahan) untuk form pengajuan di HP, hanya yang aktif.

### F2. Aturan Pengajuan (`layanan-mandiri.atur`)
`GET/PUT /self-service-settings` — `{ eligible_employment_statuses: ["Karyawan Casual"], leave_min_notice_days: 3,
attachment_max_mb: 2, employee_cancel_rule: "while_pending", overtime_record_max_days_after: 2,
overtime_min_start_after_shift_minutes: null (null = ikut Pengaturan Lembur), supervisor_reminder_days: 2,
payslip_auto_publish: true, payslip_offline_allowed: false }`. Diperiksa server di endpoint mobile dan dikirim ke HP sebagai
keterangan.

### F3. Pengajuan & persetujuan
- Satu tabel pengajuan untuk `permit`, `leave`, `overtime`, `field_duty` (dinas luar datang dari absen mode `field_duty`, lihat
  `API-MOBILE.md` "Perbedaan dari PRD" no. 1 — ikuti itu). Status: `pending_supervisor`, `pending_hr`, `approved`, `rejected`,
  `cancelled`. Lampiran memakai tabel `files` yang sudah ada.
- Atasan dari relasi jabatan pada TANGGAL pengajuan (sama dengan absen oleh atasan; naik satu level bila penugasan atasan
  berakhir). Endpoint mobile `approvals` sesuai `API-MOBILE.md`.
- Pengingat ke atasan bila belum memutuskan setelah `supervisor_reminder_days` (notifikasi mobile `GET /mobile/notifications`).

### F4. Verifikasi Pengajuan — web (`pengajuan.verifikasi`)
- `GET /self-service-requests` — query `type`, `status`, `sub_unit_id`, `period`, `search`, `page`; `meta.counts` per jenis
  (Semua/Izin/Cuti/Lembur/Dinas Luar) dan per status. Item: `{ id, number, type, employee: { id, name, position_title,
  work_group_name }, summary: "Cuti Tahunan · 3 hari", date_range: { start, end }, time_range: { start, end } | null,
  supervisor: { name, decision: "approved|rejected|null", decided_at }, attachments_count, attachment_label, status }`.
- `GET /self-service-requests/summary?period=` — `{ pending_hr, pending_supervisor, pending_supervisor_overdue,
  approved_this_month, rejected_this_month: { total, by_supervisor, by_hr } }`.
- `GET /self-service-requests/{id}` — item + `details` (sesuai jenis: jenis izin/cuti, durasi dihitung dari jadwal, pengganti,
  no. HP, alasan, kode kehadiran; lembur: jam, durasi, jenis, shift hari itu, keterangan, hasil cek aturan lembur; dinas luar:
  GPS + akurasi, tujuan, agenda, pihak ditemui, estimasi selesai, no. surat tugas, absen masuk/pulang),
  `attachments: [{ name, size, url }]`, `timeline: [{ step, actor_name, at, note, state: done|now|todo|rejected }]`,
  `team_availability` (cuti/izin: per tanggal `{ date, present, absent_names, strength, total }`),
  `overtime_recap` (lembur: total jam & kali bulan ini, jam minggu ini, perkiraan upah — perkiraan upah hanya untuk `upah.kelola`),
  `leave_accumulation` (izin/cuti: akumulasi tahun ini per jenis, termasuk pengajuan ini; BUKAN saldo).
- `POST /self-service-requests/{id}/verify` — `{ note? }`; hanya `pending_hr`. Efek: izin/cuti → isi `attendance_days` dengan kode
  jenisnya; lembur → buat `OvertimeEntry` sumber `mobile` di periode berjalan; dinas luar → absen ditandai valid. Ditolak 422 bila
  periode upah sudah dikunci. Notifikasi ke karyawan & atasan.
- `POST /self-service-requests/verify-bulk` — `{ ids: [] }`; jawaban per id.
- `POST /self-service-requests/{id}/reject` — `{ reason_code (team_short|attachment_invalid|too_late|other), reason,
  note_for_employee? }`.

### F5. Rekap Izin & Cuti (pengganti "Saldo Cuti" di mockup; `layanan-mandiri.atur`)
- `GET /leave-recap?year=&search=&sub_unit_id=&employment_status=&page=` — per karyawan: `{ employee, totals: { leave_days,
  permit_days, permit_hours }, by_type: [{ leave_type_id, name, days, hours }], pending_days }`.
- `GET /mobile/leave-summary` DIUBAH (beri tahu tim mobile): hapus `annual_quota`, `annual_used`, `annual_remaining`; ganti dengan
  `{ year, leave_days_used, permit_days_used, pending_days, by_type: [{ name, days }], permits_this_month, min_notice_days }`.

### F6. Slip Upah di Aplikasi (`layanan-mandiri.atur`, angka upah perlu `upah.kelola`)
- Slip terbit otomatis saat periode Daftar Upah dikunci (bila `payslip_auto_publish`); periode draf tidak pernah tampil.
- Catat `opened_at` dan `downloaded_at` per slip dari `GET /mobile/payslips/{period}` dan unduhan PDF.
- `GET /payslips?period=&search=&status=&page=` — per karyawan: `{ employee, net_pay, bank: { name, account_masked },
  status: published|opened|downloaded|no_account, opened_at }`; `GET /payslips/summary?period=` — `{ published, locked_at,
  opened, downloaded, no_account }`.
- `GET /payslips/{period}/{employee}` — rincian slip seperti yang dikirim ke HP (untuk pratinjau).
- `POST /payslips/{period}/notify` — kirim ulang notifikasi ke yang belum membuka.

---

## Bagian G: Audit log & ringkasan

- Entitas audit baru: `lokasi_absen`, `akun_mobile` (buat, ubah, reset sandi, lepas HP, cabut token, aktif/nonaktif),
  `jenis_izin_cuti`, `aturan_pengajuan`, `pengajuan` (verifikasi/tolak). Tambahkan ke enum entity type & label.
- Mood/curhat dan tinjauan absen bertanda TIDAK ke audit log umum (punya log sendiri).
- Test minimal per bagian: hak akses per peran & cakupan sub unit, validasi 422, efek samping (reset sandi melepas HP; verifikasi
  mengisi absensi/lembur; curhat anonim tanpa identitas; job anonimisasi).
- Ringkasan akhir: daftar endpoint final, perbedaan dari dokumen ini, dan daftar perubahan yang harus diikuti aplikasi mobile
  (minimal: header `X-Pending-Events`, `leave-summary` baru, `GET /mobile/leave-types`).
