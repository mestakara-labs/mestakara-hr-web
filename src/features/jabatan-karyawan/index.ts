/**
 * PINTU DEPAN FITUR jabatan-karyawan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/jabatan-karyawan`) atau dari
 * `@/features/jabatan-karyawan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/assignment-rules";
export * from "./domain/assignment";
export * from "./domain/supervisor-change";
export type { AssignmentListParams, AssignmentRepository } from "./domain/assignment-repository";
export { createJabatanKaryawanModule, jabatanKaryawanModule } from "./jabatan-karyawan.factory";
