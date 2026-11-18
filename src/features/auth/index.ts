/**
 * PINTU DEPAN FITUR auth.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/auth`) atau dari
 * `@/features/auth/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/abilities";
export * from "./domain/auth-user";
export * from "./domain/user";
export type { AuthRepository } from "./domain/auth-repository";
export { authModule, createAuthModule } from "./auth.factory";
