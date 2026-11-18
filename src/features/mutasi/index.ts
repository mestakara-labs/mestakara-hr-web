/**
 * PINTU DEPAN FITUR mutasi.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/mutasi`) atau dari
 * `@/features/mutasi/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/transfer-rules";
export * from "./domain/transfer";
export type { TransferRepository } from "./domain/transfer-repository";
export { createMutasiModule, mutasiModule } from "./mutasi.factory";
