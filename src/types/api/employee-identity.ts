/**
 * IDENTITAS KARYAWAN yang SERAGAM di semua tabel desain v2 (Approval, Rekap, Slip, Akun & Perangkat, ...).
 *
 * Bentuknya sama persis dengan objek `employee` di setiap item daftar backend
 * (docs/prompt-backend-desain-v2.md, Bagian A). Jabatan & penempatan diambil PADA TANGGAL datanya
 * (tanggal absen / lembur), bukan hari ini. Nilai yang tidak ada = null.
 */
export interface EmployeeIdentity {
  /** UUID karyawan */
  id: string;
  name: string;
  /** null = belum ada foto (tampil inisial) */
  photo_url: string | null;
  nik: string | null;
  registration_number: string | null;
  /** mis. "Karyawan Casual" */
  employment_status: string | null;
  position_title: string | null;
  /** Keterangan jabatan, mis. "F&B" (tampil "Supervisor (F&B)"). null = tidak ada. */
  position_description: string | null;
  division_name: string | null;
  sub_unit: { id: string; name: string } | null;
  placement_object_name: string | null;
  work_group_name: string | null;
}
