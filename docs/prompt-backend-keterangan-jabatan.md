# Prompt untuk Tim Backend: Keterangan Jabatan Ikut Dikirim di Semua Data yang Membawa Jabatan

> Salin seluruh isi di bawah garis ke agen (Claude Code) yang bekerja di `apps/mestakara-hr/api`.
> Disusun oleh front end web (1 Desember 2026). Semua isian di dokumen ini **[dipakai FE]**: front end sudah
> membacanya. Kalau backend belum mengirimnya, tampilan tetap jalan (keterangan dianggap kosong), tapi jabatan
> bernama sama tidak bisa dibedakan.

---

Kamu bekerja di backend Laravel `apps/mestakara-hr/api` (Mestakara HR).

## Latar belakang & keputusan pemilik (1 Desember 2026)

Ada jabatan bernama sama di bidang berbeda, mis. dua jabatan **"Supervisor"**: satu di bidang F&B, satu di bidang
Operasional. Master Jabatan sudah punya isian **Keterangan** (`positions.description`), tapi selama ini hanya dikirim
oleh `GET /positions` dan `GET /organization`. Data lain hanya mengirim nama jabatannya, sehingga di layar keduanya
sama-sama tampil "Supervisor".

Keputusan pemilik:

- Di **setiap tampilan** yang menampilkan jabatan, keterangan ditulis di dalam kurung: **"Supervisor (F&B)"**,
  **"Supervisor (Operasional)"**. Kalau keterangan kosong, tetap "Supervisor". Format ini disusun **front end**;
  backend cukup mengirim nama dan keterangan **terpisah**. JANGAN menggabungkannya di backend.
- Filter "Jabatan" di Rekap Hadir, Rekap Lembur, Approval Lembur, dan Pengajuan **tetap** memakai nama jabatan
  (`position_title[]`). Kalau mencari "Supervisor", kedua jabatan boleh muncul (sudah ada kolom Bidang untuk membedakan).
  Parameter filter TIDAK berubah.
- Di bagan organisasi, kartu tidak diubah; keterangan hanya tampil di panel detail (data dari `GET /organization`
  sudah lengkap).

## Aturan kerja

1. Sebelum menulis kode, baca `CLAUDE.md`, lalu `.ai/rules/index.md`, lalu semua file aturan yang cocok. Ikuti pola yang sudah ada.
2. Buat rencana kerja dulu dan minta konfirmasi pemilik sebelum mengubah file.
3. Setiap perubahan perilaku harus punya feature test. Jalankan test yang terkait sampai lulus.
4. Respons tetap `{ success, message, data, errors? }`, field snake_case.
5. Di akhir, tulis ringkasan kontrak API final untuk front end web.

## Aturan umum isian baru

- Nilainya diambil dari `positions.description` jabatan yang sama dengan nama jabatan di sebelahnya
  (pada tanggal acuan yang sama, kalau datanya per tanggal).
- Tipe `string | null`. Kirim `null` (bukan `""`) kalau keterangan kosong, jabatan tidak ditemukan, atau belum ditempatkan.
- Penamaan:
  - di samping `position_title` → **`position_description`**
  - di samping `position_name` → **`position_description`**
  - di samping `position` (string) → **`position_description`**
  - di dalam objek jabatan bersarang (`position: { title, ... }`) → **`description`**

## Daftar isian baru per endpoint

### A. Jabatan Karyawan — `GET /employee-positions`, `GET /employee-positions/{id}`

```jsonc
{
  "position": { "id": "...", "code": "JAB-071", "title": "Supervisor", "description": "F&B", "brm_level": 4, ... },
  "supervisors": [
    { "assignment_id": "...", "employee_name": "...", "position_title": "Supervisor", "position_description": "F&B", "assignment_status": "Definitif" }
  ]
}
```

Objek atasan (`AssignmentSupervisor`) yang sama juga dipakai di bagian C, D, E — semuanya ikut membawa `position_description`.

### B. Karyawan — `GET /employees`, `GET /employees/{id}`

`position` (jabatan utama) dan setiap item `active_positions[]` (`EmployeePlacement`) mendapat **`description`**:

```jsonc
"position": { "assignment_id": "...", "id": "...", "title": "Supervisor", "description": "Operasional", "brm_level": 4, ... }
```

### C. Mutasi & Penempatan — `GET /employee-transfers`, `GET /employee-transfers/{id}`, `POST /employee-transfers/preview`

- `items[].from.position_description`
- `items[].to.position_description`, `items[].to.supervisors[].position_description`
- `supervisor_changes[].position_description` (bawahan yang atasannya berubah)
- `supervisor_changes[].from[].position_description` dan `supervisor_changes[].to[].position_description` (`TransferPersonRef`)
- `signer.position_description` dan `basis_document_signer.position_description` (lihat bagian F)

### D. Penambahan Karyawan — `GET /employee-additions`, `GET /employee-additions/{id}`

- `items[].placement.position_description`, `items[].placement.supervisors[].position_description`
- penandatangan dokumen (`document.signer`, `items[].document.signer`) → bagian F

### E. Penonaktifan Karyawan — `GET /employee-deactivations/{id}`, `POST /employee-deactivations/preview`

- `impact.ended_assignments[].position_description`
- `impact.subordinates[].position_description`, `impact.subordinates[].from[]` / `to[]` → `position_description`
- penandatangan dokumen → bagian F

### F. Penandatangan dokumen (`SignerResource`) — di C, D, E

```jsonc
{ "source": "Unit", "assignment_id": "...", "name": "...", "position_title": "Supervisor", "position_description": "F&B" }
```

Untuk sumber "Kantor Regional" / "Head Office" (jabatan diketik manual) kirim `position_description: null`.

### G. Identitas karyawan seragam (`EmployeeIdentity`, desain v2 Bagian A)

Objek `employee` di semua daftar desain v2 mendapat **`position_description`** di samping `position_title`,
diambil pada tanggal datanya, sama seperti `position_title`. Endpoint yang dipakai front end:
`/attendance-records`, `/manual-attendances`, `/overtime-requests`, `/overtime-recap`, `/leave-requests` (Pengajuan),
`/leave-recap`, `/payslips`, `/mobile-accounts`, `/wellbeing` (catatan mood), `/admin-accounts` (karyawan dikelola),
`/employees/{id}/attendance-*` (halaman absensi per karyawan), riwayat upah per karyawan, dan endpoint lain yang
mengirim objek `employee` berbentuk sama.

### H. Data upah & absensi yang mengirim `position` berupa teks

Tambahkan **`position_description`** di samping `position` pada:

- `GET /payroll` (baris Daftar Upah)
- `GET /wage-schemes` (baris Skema Upah)
- `GET /attendance-summaries` dan `GET /overtime-entries` (`AttendanceEmployeeWageInfo`)
- `GET /dw-overtime-recommendations` / `GET /dw-overtime-targets` (`DwRecommendationEmployee`)

### I. Konversi Finger Print — `MatchEmployee`

Objek karyawan ringkas (`position_name`) di `GET /fingerprint-conversions/*` (tabel cocokkan, pratinjau, kalender scan)
dan `GET /machine-id-mappings` mendapat **`position_description`**.

## Yang TIDAK berubah

- `GET /positions` dan `GET /organization`: sudah mengirim `description`.
- Parameter filter `position_title[]` dan pencarian jabatan.
- Isi dokumen SK / petikan yang dibuat backend: belum diminta pemilik. Kalau backend ingin ikut menulis keterangan
  jabatan di dokumen, tanyakan pemilik dulu.
