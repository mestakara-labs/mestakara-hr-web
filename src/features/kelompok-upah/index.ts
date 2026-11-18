/**
 * PINTU DEPAN FITUR kelompok-upah.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/kelompok-upah`) atau dari
 * `@/features/kelompok-upah/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/payroll-group";
export type { PayrollGroupRepository } from "./domain/payroll-group-repository";
export { createKelompokUpahModule, kelompokUpahModule } from "./kelompok-upah.factory";
