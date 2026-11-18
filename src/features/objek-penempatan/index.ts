/**
 * PINTU DEPAN FITUR objek-penempatan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/objek-penempatan`) atau dari
 * `@/features/objek-penempatan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/placement-object";
export type { PlacementObjectRepository } from "./domain/placement-object-repository";
export { createObjekPenempatanModule, objekPenempatanModule } from "./objek-penempatan.factory";
