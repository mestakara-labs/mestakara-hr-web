/**
 * PENYESUAI IDENTITAS KARYAWAN dari backend -> EmployeeIdentity (desain v2).
 *
 * Selama backend belum mengirim bentuk Bagian A (docs/prompt-backend-desain-v2.md), sebagian endpoint masih
 * mengirim bentuk lama: `sub_unit_name` (teks) tanpa `sub_unit`, tanpa objek penempatan / regu / bidang / foto.
 * Fungsi ini menerima kedua bentuk, dan isian yang belum dikirim menjadi null (tampil "-").
 *
 *   toEmployeeIdentity({ id, name, sub_unit_name: "Gunung Mas", ... })
 *     -> { ..., sub_unit: { id: "", name: "Gunung Mas" }, placement_object_name: null, ... }
 *
 * Hapus penyesuai ini setelah semua endpoint mengirim bentuk Bagian A.
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

/** Bentuk `employee` yang mungkin datang dari backend (baru atau lama). */
export type RawEmployeeIdentity = Partial<EmployeeIdentity> & {
  id: string;
  name: string;
  /** Bentuk lama: nama sub unit saja */
  sub_unit_name?: string | null;
};

export function toEmployeeIdentity(raw: RawEmployeeIdentity): EmployeeIdentity {
  return {
    id: raw.id,
    name: raw.name,
    photo_url: raw.photo_url ?? null,
    nik: raw.nik ?? null,
    registration_number: raw.registration_number ?? null,
    employment_status: raw.employment_status ?? null,
    position_title: raw.position_title ?? null,
    position_description: raw.position_description ?? null,
    division_name: raw.division_name ?? null,
    sub_unit: raw.sub_unit ?? (raw.sub_unit_name ? { id: "", name: raw.sub_unit_name } : null),
    placement_object_name: raw.placement_object_name ?? null,
    work_group_name: raw.work_group_name ?? null,
  };
}
