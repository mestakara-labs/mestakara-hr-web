/**
 * PINTU DEPAN FITUR AKUN & PERANGKAT (akun aplikasi mobile karyawan).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/akun-mobile`).
 */
export * from "./domain/mobile-account";
export * from "./domain/mobile-account-rules";
export type { MobileAccountRepository } from "./domain/mobile-account-repository";
export { akunMobileModule, createAkunMobileModule } from "./akun-mobile.factory";
