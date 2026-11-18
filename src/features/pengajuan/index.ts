/**
 * PINTU DEPAN FITUR VERIFIKASI PENGAJUAN (izin, cuti, lembur, dinas luar dari aplikasi mobile).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/pengajuan`).
 */
export * from "./domain/self-service-request";
export * from "./domain/self-service-request-rules";
export type { SelfServiceRequestRepository } from "./domain/self-service-request-repository";
export { createPengajuanModule, pengajuanModule } from "./pengajuan.factory";
