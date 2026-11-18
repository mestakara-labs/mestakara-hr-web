/**
 * PINTU DEPAN FITUR penambahan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/penambahan`) atau dari
 * `@/features/penambahan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/activation-rules";
export * from "./domain/employee-activation";
export type { ActivationRepository } from "./domain/activation-repository";
export { createPenambahanModule, penambahanModule } from "./penambahan.factory";
