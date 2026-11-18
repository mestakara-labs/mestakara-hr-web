/**
 * PINTU DEPAN FITUR shift.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/shift`) atau dari
 * `@/features/shift/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/shift-rules";
export * from "./domain/shift";
export type { ShiftRepository } from "./domain/shift-repository";
export { createShiftModule, shiftModule } from "./shift.factory";
