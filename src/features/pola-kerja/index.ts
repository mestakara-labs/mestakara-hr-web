/**
 * PINTU DEPAN FITUR pola-kerja.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/pola-kerja`) atau dari
 * `@/features/pola-kerja/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/work-pattern-rules";
export * from "./domain/work-pattern";
export type { WorkPatternRepository } from "./domain/work-pattern-repository";
export { createPolaKerjaModule, polaKerjaModule } from "./pola-kerja.factory";
