/**
 * PINTU DEPAN FITUR REKAP DAFTAR HADIR (desain v2; dulu "Absen Bertanda").
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/rekap-hadir`).
 */
export * from "./domain/attendance-record";
export * from "./domain/attendance-record-rules";
export type { AttendanceRecordRepository } from "./domain/attendance-record-repository";
export * from "./domain/manual-attendance";
export * from "./domain/manual-attendance-rules";
export type { ManualAttendanceRepository } from "./domain/manual-attendance-repository";
export { createRekapHadirModule, rekapHadirModule } from "./rekap-hadir.factory";
