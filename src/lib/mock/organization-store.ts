/**
 * TEMPAT PENYIMPANAN DATA MOCK bidang, sub unit, kategori objek, objek penempatan, jabatan,
 * karyawan, penugasan jabatan, riwayat atasan, usulan mutasi, usulan penambahan, dan usulan penonaktifan,
 * di memori server.
 *
 * Semua file *-mock.ts dan bagan struktur organisasi membaca dan mengubah data
 * di SINI. Jadi kalau jabatan seorang karyawan berubah (lewat mutasi),
 * bagan organisasi dan statistik karyawan ikut berubah.
 *
 * Catatan: datanya kembali ke isi awal setiap kali server Next di-restart.
 */
import { mobileAccountOf } from "./mobile/account-mock";
import { DEFINITIVE_STATUS, getAssignmentPeriod, isAssignmentActive } from "@/features/jabatan-karyawan/domain/assignment-rules";
import { ACTIVATION_STATUS, EMPLOYEE_ACTIVE_STATUS } from "@/features/penambahan/domain/activation-rules";
import { monthsSince, parseDate, toDateText } from "@/lib/date";
import { findHighestEducation, findMissingEmployeeFields, sortByHighestEducation } from "@/features/karyawan/domain/employee-rules";
import type { AssignmentResource, AssignmentSupervisor } from "@/features/jabatan-karyawan/domain/assignment";
import type { DivisionResource } from "@/features/bidang";
import type { EmployeePlacement, EmployeeProfileResource } from "@/features/karyawan/domain/employee";
import type { EmployeeResource, PositionResource } from "@/features/jabatan/domain/position";
import type { PlacementCategoryResource } from "@/features/kategori-objek/domain/placement-category";
import type { PlacementObjectResource } from "@/features/objek-penempatan/domain/placement-object";
import type { SubUnitResource } from "@/features/sub-unit/domain/sub-unit";
import type { SupervisorChangeResource } from "@/features/jabatan-karyawan/domain/supervisor-change";

import {
  mockActivations,
  mockAssignments,
  mockDivisions,
  mockEmployees,
  mockPlacementCategories,
  mockPlacementObjects,
  mockPositions,
  mockSubUnits,
  mockTransfers,
} from "./organization";
import type { ActivationRecord } from "./organization/activations";
import type { AssignmentRecord } from "./organization/assignments";
import type { DivisionRecord } from "./organization/divisions";
import type { EmployeeRecord } from "./organization/employees";
import type { PositionRecord } from "./organization/helpers";
import type { PlacementCategoryRecord, PlacementObjectRecord, SubUnitRecord } from "./organization/placements";
import { mockSupervisorChanges, type SupervisorChangeRecord } from "./organization/supervisor-changes";
import { mockTerminations, type TerminationRecord } from "./organization/terminations";
import type { TransferRecord } from "./organization/transfers";

/**
 * Versi BENTUK data mock. Naikkan angka ini setiap kali bentuk data di bawah
 * diubah (mis. ada isian baru), supaya data lama di memori server dibuang dan
 * diisi ulang otomatis — tanpa perlu me-restart `npm run dev`.
 */
const STORE_VERSION = 42;

interface OrganizationStore {
  version: number;
  divisions: DivisionRecord[];
  subUnits: SubUnitRecord[];
  placementCategories: PlacementCategoryRecord[];
  placementObjects: PlacementObjectRecord[];
  positions: PositionRecord[];
  employees: EmployeeRecord[];
  assignments: AssignmentRecord[];
  supervisorChanges: SupervisorChangeRecord[];
  transfers: TransferRecord[];
  activations: ActivationRecord[];
  terminations: TerminationRecord[];
}

/**
 * Datanya disimpan di `globalThis` (objek global milik server), bukan di variabel
 * biasa. Alasannya: saat development, Next bisa memuat ulang file ini secara
 * terpisah untuk tiap route handler. Variabel biasa akan ikut ter-reset, sedangkan
 * `globalThis` tetap sama untuk semua route handler.
 */
const globalForMock = globalThis as typeof globalThis & {
  mockOrganizationStore?: OrganizationStore;
};

/** Ambil tempat penyimpanan. Diisi data awal saat pertama kali dipanggil, atau saat versinya berubah. */
export function getStore(): OrganizationStore {
  const currentStore = globalForMock.mockOrganizationStore;
  if (currentStore && currentStore.version === STORE_VERSION) return currentStore;

  // Belum ada, atau bentuknya sudah kedaluwarsa -> isi dengan data awal.
  const freshStore: OrganizationStore = {
    version: STORE_VERSION,
    // structuredClone = salinan lengkap, supaya data awal tidak ikut berubah.
    divisions: structuredClone(mockDivisions),
    subUnits: structuredClone(mockSubUnits),
    placementCategories: structuredClone(mockPlacementCategories),
    placementObjects: structuredClone(mockPlacementObjects),
    positions: structuredClone(mockPositions),
    employees: structuredClone(mockEmployees),
    assignments: structuredClone(mockAssignments),
    supervisorChanges: structuredClone(mockSupervisorChanges),
    transfers: structuredClone(mockTransfers),
    activations: structuredClone(mockActivations),
    terminations: structuredClone(mockTerminations),
  };
  globalForMock.mockOrganizationStore = freshStore;

  return freshStore;
}

/** Penugasan yang masih berjalan hari ini. */
export function getActiveAssignments(today: string = toDateText(new Date())): AssignmentRecord[] {
  return getStore().assignments.filter((assignment) => isAssignmentActive(assignment, parseDate(today)));
}

/**
 * Jabatan + nama bidang + pegawai pemegangnya, siap dikirim ke browser.
 * Pemegang jabatan = karyawan yang punya penugasan AKTIF di jabatan ini.
 */
export function toPositionResource(position: PositionRecord): PositionResource {
  const { divisions, employees, subUnits } = getStore();
  const activeAssignments = getActiveAssignments();
  const activeIds = new Set(activeAssignments.map((assignment) => assignment.id));
  const division = divisions.find((item) => item.id === position.division_id);

  const holders = activeAssignments
    .filter((assignment) => assignment.position_id === position.id)
    .flatMap((assignment): EmployeeResource[] => {
      const employee = employees.find((item) => item.id === assignment.employee_id);
      if (!employee) return [];

      return [
        {
          id: employee.id,
          assignment_id: assignment.id,
          assignment_status: assignment.assignment_status,
          nik: employee.nik ?? "-",
          name: employee.name,
          email: employee.email ?? "",
          phone: employee.phone ?? "",
          whatsapp: employee.whatsapp ?? "",
          sub_unit_name: subUnits.find((item) => item.id === assignment.sub_unit_id)?.name ?? "-",
          placement_object_name: toObjectName(assignment.placement_object_id),
          // Atasan yang penugasannya sudah selesai tidak digambar lagi di bagan.
          supervisor_assignment_ids: assignment.supervisor_assignment_ids.filter((id) => activeIds.has(id)),
        },
      ];
    });

  return { ...position, division_name: division?.name ?? null, employees: holders };
}

/**
 * SEMUA jabatan yang sedang dipegang seorang karyawan pada tanggal `today` ("YYYY-MM-DD"),
 * lengkap dengan bidang, sub unit, dan objek penempatannya.
 *
 * Urutannya = urutan jabatan UTAMA lebih dulu:
 *   1. penugasan Definitif di depan,
 *   2. lalu Level BRM tertinggi (angka BRM terkecil).
 * Jadi jabatan utama selalu ada di indeks 0. Daftar kosong = belum ditempatkan.
 *
 * Jabatan utama dipakai untuk golongan (karpim/karpel), usia pensiun, dan kolom Jabatan di tabel karyawan.
 */
function findActivePlacements(employeeId: string, today: string): EmployeePlacement[] {
  const { positions } = getStore();

  return getActiveAssignments(today)
    .filter((assignment) => assignment.employee_id === employeeId)
    .flatMap((assignment) => {
      const position = positions.find((item) => item.id === assignment.position_id);
      return position ? [{ assignment, position }] : [];
    })
    .sort((a, b) => {
      const aIsDefinitive = a.assignment.assignment_status === DEFINITIVE_STATUS ? 0 : 1;
      const bIsDefinitive = b.assignment.assignment_status === DEFINITIVE_STATUS ? 0 : 1;
      if (aIsDefinitive !== bIsDefinitive) return aIsDefinitive - bIsDefinitive;

      return a.position.brm_level - b.position.brm_level;
    })
    .map(({ assignment, position }) => toEmployeePlacement(assignment, position));
}

/** Satu penugasan -> jabatan + bidang + sub unit + objek penempatan (siap dikirim ke browser). */
function toEmployeePlacement(assignment: AssignmentRecord, position: PositionRecord): EmployeePlacement {
  const { divisions, placementCategories, placementObjects, subUnits } = getStore();

  const division = divisions.find((item) => item.id === position.division_id);
  const subUnit = subUnits.find((item) => item.id === assignment.sub_unit_id);
  const placementObject = placementObjects.find((item) => item.id === assignment.placement_object_id);
  const category = placementCategories.find((item) => item.id === placementObject?.category_id);

  return {
    assignment_id: assignment.id,
    id: position.id,
    title: position.title,
    description: position.description,
    brm_level: position.brm_level,
    job_grade: position.job_grade,
    assignment_status: assignment.assignment_status,
    division: division ? { id: division.id, name: division.name } : null,
    sub_unit: {
      id: assignment.sub_unit_id,
      name: subUnit?.name ?? "-",
      afdeling_code: subUnit?.afdeling_code ?? null,
    },
    placement_object: placementObject
      ? { id: placementObject.id, name: placementObject.name, category_name: category?.name ?? null }
      : null,
  };
}

/**
 * Karyawan siap dikirim ke browser, ditambah isian yang dihitung:
 *   - `position`           = jabatan utama + bidang, sub unit, objek (null = belum ditempatkan)
 *   - `active_positions`   = semua jabatan yang sedang dipegang, jabatan utama di urutan pertama
 *   - `education`, `major` = jenjang & jurusan TERTINGGI di riwayat pendidikan
 *   - `educations`         = diurutkan dari jenjang tertinggi, + alamat file ijazah
 *   - `active_status`      = Belum Aktif / Aktif / Nonaktif (lihat getEmployeeActiveStatus)
 *   - `inactive_since`     = TMT nonaktif terakhir (hanya kalau sedang Nonaktif)
 *   - `service_months`     = masa kerja dalam bulan, TANPA masa nonaktif
 *   - `missing_fields`     = isian wajib yang masih kosong (draf karyawan)
 *
 * `position`, `active_positions`, `active_status`, `inactive_since`, dan `service_months` dihitung PADA TANGGAL `today`
 * ("YYYY-MM-DD", bawaan hari ini) — dipakai filter Periode Data. Biodata lainnya selalu data terbaru.
 */
export function toEmployeeProfileResource(
  employee: EmployeeRecord,
  today: string = toDateText(new Date()),
): EmployeeProfileResource {
  // Isi file (file_data) tidak ikut dikirim; yang dikirim alamatnya saja.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { file_data, ...rest } = employee;
  const placements = findActivePlacements(employee.id, today);
  const highestEducation = findHighestEducation(employee.educations);
  const fileUrl = (query: string) => `/api/employees/${employee.id}/files?${query}`;

  const activeStatus = getEmployeeActiveStatus(employee.id, today);
  const lastEvent = getStatusEvents(employee.id, today).at(-1);

  return {
    ...rest,
    active_status: activeStatus,
    inactive_since: activeStatus === EMPLOYEE_ACTIVE_STATUS.inactive ? (lastEvent?.date ?? null) : null,
    service_months: getServiceMonths(employee.id, today),
    missing_fields: findMissingEmployeeFields(employee),
    educations: sortByHighestEducation(employee.educations).map((education) => ({
      ...education,
      certificate_file_url: education.certificate_file ? fileUrl(`type=ijazah&education=${education.id}`) : null,
    })),
    education: highestEducation?.level ?? "-",
    major: highestEducation?.major ?? null,
    position: placements[0] ?? null,
    active_positions: placements,
    mobile_account: mobileAccountOf(employee.id),
  };
}

/**
 * Penugasan siap dikirim ke browser: id-id diganti dengan nama karyawan,
 * jabatan, sub unit, objek, dan atasannya.
 */
export function toAssignmentResource(assignment: AssignmentRecord): AssignmentResource {
  const { divisions, employees, placementCategories, placementObjects, positions, subUnits, transfers } = getStore();

  const transfer = transfers.find((item) => item.id === assignment.transfer_id);
  const employee = employees.find((item) => item.id === assignment.employee_id);
  const position = positions.find((item) => item.id === assignment.position_id);
  const subUnit = subUnits.find((item) => item.id === assignment.sub_unit_id);
  const division = divisions.find((item) => item.id === position?.division_id);

  return {
    id: assignment.id,
    employee: {
      id: assignment.employee_id,
      name: employee?.name ?? "-",
      nik: employee?.nik ?? null,
      photo_url: employee?.photo_url ?? null,
    },
    position: {
      id: assignment.position_id,
      code: position?.code ?? "-",
      title: position?.title ?? "-",
      description: position?.description ?? null,
      brm_level: position?.brm_level ?? 6,
      job_grade: position?.job_grade ?? null,
      division_name: division?.name ?? null,
    },
    sub_unit: { id: assignment.sub_unit_id, name: subUnit?.name ?? "-" },
    placement_object: toAssignmentObject(assignment.placement_object_id, placementObjects, placementCategories),
    is_primary: isPrimaryToday(assignment),
    assignment_status: assignment.assignment_status,
    supervisors: toSupervisorList(assignment.supervisor_assignment_ids),
    start_date: assignment.start_date,
    end_date: assignment.end_date,
    is_active: isAssignmentActive(assignment),
    period: getAssignmentPeriod(assignment),
    transfer: transfer ? { id: transfer.id, decree_number: transfer.decree_number ?? "-" } : null,
    decree_type: assignment.decree_type,
    decree_number: assignment.decree_number,
    decree_date: assignment.decree_date,
    decree_file: assignment.decree_file,
    decree_file_url: assignment.decree_file ? `/api/employee-positions/${assignment.id}/decree-file` : null,
    notes: assignment.notes,
  };
}

/**
 * Daftar id penugasan atasan -> nama karyawan & jabatannya, siap dikirim ke browser.
 * Id yang sudah tidak ada dilewati.
 */
export function toSupervisorList(supervisorAssignmentIds: string[]): AssignmentSupervisor[] {
  const { assignments, employees, positions } = getStore();

  return supervisorAssignmentIds.flatMap((supervisorId) => {
    const supervisor = assignments.find((item) => item.id === supervisorId);
    if (!supervisor) return [];
    const position = positions.find((item) => item.id === supervisor.position_id);

    return [
      {
        assignment_id: supervisor.id,
        employee_name: employees.find((item) => item.id === supervisor.employee_id)?.name ?? "-",
        position_title: position?.title ?? "-",
        position_description: position?.description ?? null,
        assignment_status: supervisor.assignment_status,
      },
    ];
  });
}

/** Objek penugasan + nama kategorinya, siap dikirim ke browser. null = tanpa objek / objek sudah tidak ada. */
function toAssignmentObject(
  placementObjectId: string | null,
  placementObjects: PlacementObjectRecord[],
  placementCategories: PlacementCategoryRecord[],
): AssignmentResource["placement_object"] {
  const placementObject = placementObjects.find((item) => item.id === placementObjectId);
  if (!placementObject) return null;

  return {
    id: placementObject.id,
    name: placementObject.name,
    category_name: placementCategories.find((category) => category.id === placementObject.category_id)?.name ?? "-",
  };
}

/** Id objek penempatan -> namanya. null = tanpa objek / objek sudah tidak ada. Cth. "obj-bungalow" -> "Bungalow" */
export function toObjectName(placementObjectId: string | null): string | null {
  return getStore().placementObjects.find((item) => item.id === placementObjectId)?.name ?? null;
}

/**
 * Apakah penugasan ini JABATAN UTAMA karyawannya hari ini (urutan findActivePlacements, indeks 0)?
 * Hanya objek penempatan jabatan utama yang dihitung; objek jabatan rangkap tetap tersimpan.
 */
function isPrimaryToday(assignment: AssignmentRecord): boolean {
  return findActivePlacements(assignment.employee_id, toDateText(new Date()))[0]?.assignment_id === assignment.id;
}

/** Satu catatan riwayat atasan, siap dikirim ke browser. */
export function toSupervisorChangeResource(change: SupervisorChangeRecord): SupervisorChangeResource {
  const { from_ids, to_ids, ...rest } = change;

  return { ...rest, from: toSupervisorList(from_ids), to: toSupervisorList(to_ids) };
}

/** Bidang + jumlah jabatan yang memakainya, siap dikirim ke browser. */
export function toDivisionResource(division: DivisionRecord): DivisionResource {
  const positionCount = getStore().positions.filter(
    (position) => position.division_id === division.id,
  ).length;

  return { ...division, position_count: positionCount };
}

/** Sub unit + jumlah penugasan aktif & jumlah objek yang tersedia di dalamnya, siap dikirim ke browser. */
export function toSubUnitResource(subUnit: SubUnitRecord): SubUnitResource {
  const assignmentCount = getActiveAssignments().filter(
    (assignment) => assignment.sub_unit_id === subUnit.id,
  ).length;
  const objectCount = getStore().placementObjects.filter((item) => item.sub_unit_ids.includes(subUnit.id)).length;

  return { ...subUnit, assignment_count: assignmentCount, object_count: objectCount };
}

/** Kategori objek + jumlah objek di dalamnya, siap dikirim ke browser. */
export function toPlacementCategoryResource(category: PlacementCategoryRecord): PlacementCategoryResource {
  const objectCount = getStore().placementObjects.filter((item) => item.category_id === category.id).length;

  return { ...category, object_count: objectCount };
}

/**
 * Objek penempatan siap dikirim ke browser: id kategori & sub unit ditambah namanya,
 * plus jumlah penugasan aktif di objek ini.
 */
export function toPlacementObjectResource(placementObject: PlacementObjectRecord): PlacementObjectResource {
  const { placementCategories, subUnits } = getStore();
  const { sub_unit_ids, ...rest } = placementObject;
  const assignmentCount = getActiveAssignments().filter(
    (assignment) => assignment.placement_object_id === placementObject.id,
  ).length;

  return {
    ...rest,
    category_name: placementCategories.find((item) => item.id === placementObject.category_id)?.name ?? "-",
    // Urutannya mengikuti urutan master Sub Unit.
    sub_units: subUnits
      .filter((subUnit) => sub_unit_ids.includes(subUnit.id))
      .map((subUnit) => ({ id: subUnit.id, name: subUnit.name })),
    assignment_count: assignmentCount,
  };
}

/** Satu kejadian status: menjadi aktif (Penambahan) atau nonaktif (Penonaktifan) pada TMT `date`. */
interface StatusEvent {
  date: string;
  isActive: boolean;
}

/**
 * Semua kejadian status seorang karyawan yang SUDAH TIBA (TMT <= today) dari usulan Berlaku,
 * urut dari yang paling lama. Pada tanggal yang sama, penambahan dihitung lebih dulu.
 */
function getStatusEvents(employeeId: string, today: string = toDateText(new Date())): StatusEvent[] {
  const { activations, terminations } = getStore();
  const eventsOf = (usulan: { status: string; items: { employee_id: string; effective_date: string }[] }[], isActive: boolean) =>
    usulan
      .filter((item) => item.status === ACTIVATION_STATUS.effective)
      .flatMap((item) => item.items)
      .filter((item) => item.employee_id === employeeId && item.effective_date && item.effective_date <= today)
      .map((item): StatusEvent => ({ date: item.effective_date, isActive }));

  return [...eventsOf(activations, true), ...eventsOf(terminations, false)].sort(
    (a, b) => a.date.localeCompare(b.date) || Number(b.isActive) - Number(a.isActive),
  );
}

/**
 * STATUS KEPEGAWAIAN seorang karyawan pada tanggal `today`, dari kejadian TERAKHIR yang sudah tiba:
 *   - Aktif       : terakhir diaktifkan (usulan Penambahan Berlaku, TMT <= hari ini)
 *   - Nonaktif    : terakhir dinonaktifkan (usulan Penonaktifan Berlaku, TMT <= hari ini)
 *   - Belum Aktif : belum pernah aktif (draf dari wizard, atau TMT-nya belum tiba)
 * Backend nanti mengubah status dengan job harian pada TMT; di mock dihitung saat dibaca.
 */
export function getEmployeeActiveStatus(employeeId: string, today: string = toDateText(new Date())): string {
  const last = getStatusEvents(employeeId, today).at(-1);
  if (!last) return EMPLOYEE_ACTIVE_STATUS.pending;
  return last.isActive ? EMPLOYEE_ACTIVE_STATUS.active : EMPLOYEE_ACTIVE_STATUS.inactive;
}

/**
 * MASA KERJA dalam bulan penuh = jumlah semua masa AKTIF (masa nonaktif tidak dihitung):
 *
 *   aktif 2010-01-01 ── nonaktif 2015-01-01 ·· aktif lagi 2020-01-01 ── hari ini 2026-01-01
 *        60 bulan                                       72 bulan            -> 132 bulan
 *
 * Dihitung sampai tanggal `today` ("YYYY-MM-DD").
 */
function getServiceMonths(employeeId: string, today: string): number {
  let total = 0;
  let activeSince: string | null = null;

  for (const event of getStatusEvents(employeeId, today)) {
    if (event.isActive && activeSince === null) activeSince = event.date;
    if (!event.isActive && activeSince !== null) {
      total += monthsSince(activeSince, parseDate(event.date));
      activeSince = null;
    }
  }
  if (activeSince !== null) total += monthsSince(activeSince, parseDate(today));

  return Math.max(total, 0);
}

/** Jumlah SEMUA penugasan (aktif maupun riwayat) yang cocok dengan `isUsed`. */
export function countAssignments(isUsed: (assignment: AssignmentRecord) => boolean): number {
  return getStore().assignments.filter(isUsed).length;
}

/** Buat id baru yang unik, mis. "jabatan-1a2b3c4d". */
export function createId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}
