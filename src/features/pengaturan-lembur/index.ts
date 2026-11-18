/**
 * PINTU DEPAN FITUR pengaturan-lembur.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/pengaturan-lembur`) atau dari
 * `@/features/pengaturan-lembur/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/overtime-rules";
export * from "./domain/overtime-setting";
export type { OvertimeSettingRepository } from "./domain/overtime-setting-repository";
export { createPengaturanLemburModule, pengaturanLemburModule } from "./pengaturan-lembur.factory";
