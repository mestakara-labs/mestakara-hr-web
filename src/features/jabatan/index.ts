/**
 * PINTU DEPAN FITUR jabatan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/jabatan`) atau dari
 * `@/features/jabatan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/brm-level";
export * from "./domain/position-rules";
export * from "./domain/position";
// Format "Supervisor (F&B)" ada di lib karena juga dipakai lib/signer-rules (form & mock).
export { formatOptionalPositionTitle, formatPositionTitle } from "@/lib/position-title";
export type { PositionRepository } from "./domain/position-repository";
export { createJabatanModule, jabatanModule } from "./jabatan.factory";
