"use client";

import { useLoad } from "@/hooks/useLoad";
import { jabatanKaryawanModule, type AssignmentResource } from "@/features/jabatan-karyawan";
import { karyawanModule, type EmployeeProfileResource } from "@/features/karyawan";
import { lokasiAbsenModule, type AttendanceLocationResource } from "@/features/lokasi-absen";
import { objekPenempatanModule, type PlacementObjectResource } from "@/features/objek-penempatan";
import { shiftModule, type ShiftResource } from "@/features/shift";
import { subUnitModule, type SubUnitResource } from "@/features/sub-unit";
import type { WorkGroupResource } from "../domain/work-group";
import { polaKerjaModule, type WorkPatternResource } from "@/features/pola-kerja";
import { reguKerjaModule } from "../regu-kerja.factory";

/** Data pilihan yang dibutuhkan form regu (tambah, edit, kelola anggota). */
export interface ReguFormData {
  subUnits: SubUnitResource[];
  placementObjects: PlacementObjectResource[];
  patterns: WorkPatternResource[];
  employees: EmployeeProfileResource[];
  shifts: ShiftResource[];
  /** Penugasan jabatan (untuk kolom Jabatan & Sub Unit di tabel karyawan) */
  assignments: AssignmentResource[];
  /** Semua regu (untuk mengecek karyawan yang sudah aktif di regu lain) */
  groups: WorkGroupResource[];
  /** Lokasi absen mobile (pilihan "Lokasi Absen Mobile"). Kosong kalau gagal dimuat — tidak menghalangi form. */
  locations: AttendanceLocationResource[];
}

/**
 * Ambil semua data pilihan form regu sekaligus.
 *   loading = masih ada yang dimuat;  error = pesan kalau ada yang gagal;  data = null selama belum lengkap
 */
export function useReguFormData(): { data: ReguFormData | null; loading: boolean; error: string | null } {
  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const placementObjects = useLoad(() => objekPenempatanModule.repository.list(), []);
  const patterns = useLoad(() => polaKerjaModule.repository.list(), []);
  const employees = useLoad(() => karyawanModule.repository.list(), []);
  const shifts = useLoad(() => shiftModule.repository.list(), []);
  const assignments = useLoad(() => jabatanKaryawanModule.repository.list(), []);
  const groups = useLoad(() => reguKerjaModule.repository.list(), []);
  // Lokasi tidak ikut `requests`: gagal dimuat (mis. backend lama) tidak boleh menghalangi form regu.
  const locations = useLoad(() => lokasiAbsenModule.repository.list(), []);
  const requests = [subUnits, placementObjects, patterns, employees, shifts, assignments, groups];

  const loading = requests.some((request) => request.loading);
  const error = requests.find((request) => request.error)?.error ?? null;
  const data =
    subUnits.data &&
    placementObjects.data &&
    patterns.data &&
    employees.data &&
    shifts.data &&
    assignments.data &&
    groups.data
      ? {
          subUnits: subUnits.data,
          placementObjects: placementObjects.data,
          patterns: patterns.data,
          employees: employees.data,
          shifts: shifts.data,
          assignments: assignments.data,
          groups: groups.data,
          locations: locations.data ?? [],
        }
      : null;

  return { data, loading, error };
}
