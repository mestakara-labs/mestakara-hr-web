/**
 * PINTU DEPAN FITUR penonaktifan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/penonaktifan`) atau dari
 * `@/features/penonaktifan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/employee-termination";
export * from "./domain/termination-rules";
export type { TerminationRepository } from "./domain/termination-repository";
export { createPenonaktifanModule, penonaktifanModule } from "./penonaktifan.factory";
