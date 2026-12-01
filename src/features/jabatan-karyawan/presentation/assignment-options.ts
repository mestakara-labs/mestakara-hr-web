/**
 * PILIHAN-PILIHAN untuk form yang mengatur jabatan karyawan (karyawan, jabatan,
 * atasan, sub unit, objek). Dipakai form Mutasi & Penempatan dan Atur Atasan.
 */
import type { SelectOption } from "@/components/shared/FormFields";
import type { SearchOption } from "@/components/shared/SearchSelect";
import { formatPositionTitle, getBrmLevel } from "@/features/jabatan";
import { canBeSupervisor, DEFINITIVE_STATUS } from "../domain/assignment-rules";
import type { AssignmentResource, AssignmentSupervisor } from "../domain/assignment";
import type { EmployeeProfileResource } from "@/features/karyawan";
import type { PositionResource } from "@/features/jabatan";
import type { PlacementObjectResource } from "@/features/objek-penempatan";
import type { SubUnitResource } from "@/features/sub-unit";

/** Semua data yang dibutuhkan form untuk menyusun pilihan. */
export interface AssignmentFormData {
  employees: EmployeeProfileResource[];
  positions: PositionResource[];
  subUnits: SubUnitResource[];
  placementObjects: PlacementObjectResource[];
  /** Semua penugasan, untuk pilihan atasan dan pengecekan Definitif */
  assignments: AssignmentResource[];
}

/** ("Plt", "Asisten Umum") -> "Plt Asisten Umum". Status Definitif tidak ditulis. */
export function withStatus(status: string, positionTitle: string): string {
  return status === DEFINITIVE_STATUS ? positionTitle : `${status} ${positionTitle}`;
}

/**
 * Jabatan sebuah penugasan + keterangan + statusnya, mis. "Plt Supervisor (F&B)".
 * Status Definitif tidak ditulis: "Supervisor (F&B)".
 */
export function assignmentPositionLabel(assignment: Pick<AssignmentResource, "assignment_status" | "position">): string {
  return withStatus(
    assignment.assignment_status,
    formatPositionTitle(assignment.position.title, assignment.position.description),
  );
}

/** Jabatan seorang atasan + keterangan + statusnya, mis. "Plt Supervisor (F&B)". */
export function supervisorPositionLabel(supervisor: AssignmentSupervisor): string {
  return withStatus(
    supervisor.assignment_status,
    formatPositionTitle(supervisor.position_title, supervisor.position_description),
  );
}

/** Karyawan: "Asep Saepudin" + keterangan NIK (atau status karyawan kalau tanpa NIK). */
export function toEmployeeOptions(employees: EmployeeProfileResource[]): SearchOption[] {
  return employees.map((employee) => ({
    value: employee.id,
    label: employee.name,
    hint: employee.nik ? `NIK ${employee.nik}` : employee.employment_status,
  }));
}

/**
 * Jabatan: "Supervisor (F&B)" + keterangan kecil "JAB-015 · BRM-4".
 * Keterangan jabatan & kodenya ikut ditampilkan karena ada jabatan bernama sama
 * di dua bidang / wilayah (mis. "Supervisor (F&B)" dan "Supervisor (Operasional)").
 */
export function toPositionOptions(positions: PositionResource[]): SearchOption[] {
  return positions.map((position) => ({
    value: position.id,
    label: formatPositionTitle(position.title, position.description),
    hint: `${position.code} · ${getBrmLevel(position.brm_level).label}`,
  }));
}

/** Sub unit: pasangan id–nama untuk SelectField. */
export function toSubUnitOptions(subUnits: SubUnitResource[]): SelectOption[] {
  return subUnits.map((subUnit) => ({ value: subUnit.id, label: subUnit.name }));
}

/** Apakah objek ini tersedia di sub unit tersebut? */
function isObjectAvailableIn(placementObject: PlacementObjectResource, subUnitId: string): boolean {
  return placementObject.sub_units.some((subUnit) => subUnit.id === subUnitId);
}

/**
 * Objek penempatan yang TERSEDIA di sub unit yang dipilih: "Tea Bridge" + keterangan "Wisata Alam".
 * Kosong kalau sub unit belum dipilih.
 */
export function toObjectOptions(placementObjects: PlacementObjectResource[], subUnitId: string): SearchOption[] {
  return placementObjects
    .filter((placementObject) => isObjectAvailableIn(placementObject, subUnitId))
    .map((placementObject) => ({
      value: placementObject.id,
      label: placementObject.name,
      hint: placementObject.category_name,
    }));
}

/**
 * Sub unit diganti -> objek tetap terpilih kalau TERSEDIA di sub unit baru, kalau tidak dikosongkan ("").
 * Cth. sub unit Rancabali -> Malabar: Bungalow (tidak ada di Malabar) -> ""
 */
export function keepObjectIfAvailable(
  objectId: string,
  placementObjects: PlacementObjectResource[],
  subUnitId: string,
): string {
  const placementObject = placementObjects.find((entry) => entry.id === objectId);
  return placementObject !== undefined && isObjectAvailableIn(placementObject, subUnitId) ? objectId : "";
}

/** Karyawan + jabatan yang sedang dicarikan atasannya. */
export interface SupervisorTarget {
  /** Level BRM jabatannya. null = jabatan belum dipilih (belum ada calon atasan). */
  brmLevel: number | null;
  /** Karyawannya (tidak bisa menjadi atasan dirinya sendiri) */
  employeeId: string;
  /** Id penugasannya (null kalau penugasannya belum ada, mis. saat mutasi) */
  assignmentId: string | null;
}

/**
 * Calon ATASAN LANGSUNG: penugasan aktif karyawan lain di jabatan dengan level BRM
 * lebih tinggi (lihat canBeSupervisor) — dan kalau `targets` lebih dari satu,
 * calon itu harus cocok untuk SEMUANYA.
 *
 * Diurutkan dari level terdekat, mis. untuk jabatan BRM-4: BRM-3 dulu, lalu BRM-2, lalu BRM-1.
 *
 *   { label: "Asep Saepudin — Plt Asisten Umum", hint: "BRM-3" }
 */
export function toSupervisorOptions(assignments: AssignmentResource[], targets: SupervisorTarget[]): SearchOption[] {
  if (targets.length === 0) return [];

  return assignments
    .filter((assignment) => {
      const candidate = {
        id: assignment.id,
        employee_id: assignment.employee.id,
        brm_level: assignment.position.brm_level,
        is_active: assignment.is_active,
      };

      return targets.every((target) =>
        canBeSupervisor(candidate, target.brmLevel, target.employeeId, target.assignmentId),
      );
    })
    .sort((a, b) => b.position.brm_level - a.position.brm_level)
    .map((assignment) => ({
      value: assignment.id,
      label: `${assignment.employee.name} — ${assignmentPositionLabel(assignment)}`,
      hint: getBrmLevel(assignment.position.brm_level).label,
    }));
}

/** Penugasan yang sudah ada -> bahan untuk toSupervisorOptions. */
export function toSupervisorTarget(assignment: AssignmentResource): SupervisorTarget {
  return {
    brmLevel: assignment.position.brm_level,
    employeeId: assignment.employee.id,
    assignmentId: assignment.id,
  };
}

/**
 * Calon PENANDATANGAN dokumen dari unit sendiri: pejabat yang sedang menjabat,
 * urut dari level BRM tertinggi, mis. "Siti Saepudin — Manager" (BRM-1).
 */
export function toSignerOptions(assignments: AssignmentResource[]): SearchOption[] {
  return assignments
    .filter((assignment) => assignment.is_active)
    .sort((a, b) => a.position.brm_level - b.position.brm_level)
    .map((assignment) => ({
      value: assignment.id,
      label: `${assignment.employee.name} — ${assignmentPositionLabel(assignment)}`,
      hint: getBrmLevel(assignment.position.brm_level).label,
    }));
}
