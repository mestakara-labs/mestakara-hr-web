/**
 * PINTU DEPAN FITUR sub-unit.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/sub-unit`) atau dari
 * `@/features/sub-unit/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/sub-unit-rules";
export * from "./domain/sub-unit";
export type { SubUnitRepository } from "./domain/sub-unit-repository";
export { createSubUnitModule, subUnitModule } from "./sub-unit.factory";
