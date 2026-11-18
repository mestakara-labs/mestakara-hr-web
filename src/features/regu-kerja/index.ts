/**
 * PINTU DEPAN FITUR regu-kerja.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/regu-kerja`) atau dari
 * `@/features/regu-kerja/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/schedule-rules";
export * from "./domain/work-group";
export type { ProjectionParams, WorkGroupRepository } from "./domain/work-group-repository";
export { createReguKerjaModule, reguKerjaModule } from "./regu-kerja.factory";
