/**
 * PINTU DEPAN FITUR AKUN (Manajemen Akun login).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/akun`).
 */
export type { UserAccountPayload, UserAccountResource } from "./domain/user-account";
export type { UserAccountRepository } from "./domain/user-account-repository";
export * from "./domain/user-account-rules";
export { akunModule, createAkunModule } from "./akun.factory";
