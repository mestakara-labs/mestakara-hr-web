/**
 * PINTU DEPAN FITUR jadwal.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/jadwal`) atau dari
 * `@/features/jadwal/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/schedule-period-rules";
export * from "./domain/schedule";
export type { SchedulePeriodListParams, SchedulePeriodRepository } from "./domain/schedule-period-repository";
export type { ScheduleRepository } from "./domain/schedule-repository";
export { createJadwalModule, jadwalModule } from "./jadwal.factory";
