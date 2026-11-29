/**
 * PINTU DEPAN FITUR AKUN (Manajemen Role / akun login web admin).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/akun`).
 */
export type {
  AccountEmployeeOption,
  CreateUserAccountPayload,
  ManagedEmployeesSummary,
  UpdateUserAccountPayload,
  UserAccountResource,
} from "./domain/user-account";
export type { UserAccountRepository } from "./domain/user-account-repository";
export * from "./domain/user-account-rules";
export * from "./domain/managed-employee-rules";
export { akunModule, createAkunModule } from "./akun.factory";
