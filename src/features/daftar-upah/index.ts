/**
 * PINTU DEPAN FITUR daftar-upah.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/daftar-upah`) atau dari
 * `@/features/daftar-upah/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/payroll-rules";
export * from "./domain/payroll";
export * from "./domain/payroll-history";
export type { PayrollQuery, PayrollRepository } from "./domain/payroll-repository";
export type { PayrollHistoryRepository } from "./domain/payroll-history-repository";
export { createDaftarUpahModule, daftarUpahModule } from "./daftar-upah.factory";
