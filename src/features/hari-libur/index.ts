/**
 * PINTU DEPAN FITUR hari-libur.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/hari-libur`) atau dari
 * `@/features/hari-libur/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/holiday-rules";
export * from "./domain/holiday";
export type { HolidayRepository } from "./domain/holiday-repository";
export { createHariLiburModule, hariLiburModule } from "./hari-libur.factory";
