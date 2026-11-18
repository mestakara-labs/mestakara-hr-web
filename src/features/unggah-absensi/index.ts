/**
 * PINTU DEPAN FITUR unggah-absensi.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/unggah-absensi`) atau dari
 * `@/features/unggah-absensi/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/attendance-rules";
export * from "./domain/attendance-summary";
export * from "./domain/attendance";
export * from "./domain/dw-overtime-rules";
export * from "./domain/dw-overtime";
export type {
  AttendanceImportRepository,
  AttendanceQuery,
  AttendanceTemplateQuery,
} from "./domain/attendance-import-repository";
export type { AttendanceSummaryRepository } from "./domain/attendance-summary-repository";
export type { OvertimeEntryQuery, OvertimeEntryRepository } from "./domain/overtime-entry-repository";
export type { DwOvertimeTargetQuery, DwOvertimeTargetRepository } from "./domain/dw-overtime-target-repository";
export type {
  DwOvertimeRecommendationRepository,
  DwRecommendationPreviewPayload,
} from "./domain/dw-overtime-recommendation-repository";
export type { EmployeeAttendanceQuery, EmployeeAttendanceRepository } from "./domain/employee-attendance-repository";
export { createUnggahAbsensiModule, unggahAbsensiModule } from "./unggah-absensi.factory";
