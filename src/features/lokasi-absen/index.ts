/**
 * PINTU DEPAN FITUR LOKASI ABSEN (master titik absen mandiri aplikasi mobile).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/lokasi-absen`).
 */
export * from "./domain/attendance-location";
export * from "./domain/attendance-location-rules";
export type { AttendanceLocationRepository } from "./domain/attendance-location-repository";
export { createLokasiAbsenModule, lokasiAbsenModule } from "./lokasi-absen.factory";
