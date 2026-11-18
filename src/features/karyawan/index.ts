/**
 * PINTU DEPAN FITUR karyawan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/karyawan`) atau dari
 * `@/features/karyawan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/employee-retirement";
export * from "./domain/employee-rules";
export * from "./domain/employee";
export type {
  EmployeeExportParams,
  EmployeeFileParams,
  EmployeeListParams,
  EmployeeRepository,
} from "./domain/employee-repository";
export { createKaryawanModule, karyawanModule } from "./karyawan.factory";
