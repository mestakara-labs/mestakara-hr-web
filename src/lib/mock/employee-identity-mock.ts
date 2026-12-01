/**
 * Pengganti backend untuk objek `employee` yang SERAGAM di daftar desain v2
 * (docs/prompt-backend-desain-v2.md Bagian A, tipe EmployeeIdentity).
 *
 *   toEmployeeIdentity("emp-12")               -> identitas hari ini
 *   toEmployeeIdentity("emp-12", "2026-11-03") -> jabatan, penempatan, dan regu PADA tanggal itu
 */
import type { EmployeeIdentity } from "@/types/api/employee-identity";

import { getStore, toEmployeeProfileResource } from "./organization-store";
import { getScheduleStore, todayText } from "./schedule-store";

/** Identitas satu karyawan pada `date` ("YYYY-MM-DD", bawaan hari ini). null = karyawan tidak ditemukan. */
export function toEmployeeIdentity(employeeId: string, date: string = todayText()): EmployeeIdentity | null {
  const employee = getStore().employees.find((item) => item.id === employeeId);
  if (!employee) return null;

  const position = toEmployeeProfileResource(employee, date).position;
  return {
    id: employee.id,
    name: employee.name,
    photo_url: employee.photo_url ?? null,
    nik: employee.nik,
    registration_number: employee.registration_number,
    employment_status: employee.employment_status ? String(employee.employment_status) : null,
    position_title: position?.title ?? null,
    position_description: position?.description ?? null,
    division_name: position?.division?.name ?? null,
    sub_unit: position ? { id: position.sub_unit.id, name: position.sub_unit.name } : null,
    placement_object_name: position?.placement_object?.name ?? null,
    work_group_name: workGroupOf(employeeId, date)?.name ?? null,
  };
}

/** Regu tempat karyawan menjadi anggota pada `date`. null = tidak di regu mana pun. */
export function workGroupOf(employeeId: string, date: string = todayText()): { id: string; name: string } | null {
  const { workGroups, groupMembers } = getScheduleStore();
  const member = groupMembers.find(
    (item) => item.employee_id === employeeId && item.start_date <= date && (item.end_date === null || item.end_date >= date),
  );
  const group = member ? workGroups.find((item) => item.id === member.group_id) : undefined;
  return group ? { id: group.id, name: group.name } : null;
}
