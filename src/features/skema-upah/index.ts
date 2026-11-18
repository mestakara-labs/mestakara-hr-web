/**
 * PINTU DEPAN FITUR skema-upah.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/skema-upah`) atau dari
 * `@/features/skema-upah/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/wage-rules";
export * from "./domain/wage";
export type { WageSchemeQuery, WageSchemeRepository } from "./domain/wage-scheme-repository";
export { createSkemaUpahModule, skemaUpahModule } from "./skema-upah.factory";
