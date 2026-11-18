/**
 * PINTU DEPAN FITUR LAYANAN MANDIRI (jenis izin & cuti, aturan pengajuan, rekap izin & cuti, slip upah di aplikasi).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/layanan-mandiri`).
 */
export * from "./domain/self-service";
export * from "./domain/self-service-rules";
export type { SelfServiceRepository } from "./domain/self-service-repository";
export { createLayananMandiriModule, layananMandiriModule } from "./layanan-mandiri.factory";
