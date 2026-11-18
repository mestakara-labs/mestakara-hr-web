/**
 * PINTU DEPAN FITUR organisasi.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/organisasi`) atau dari
 * `@/features/organisasi/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/organization";
export type { OrganizationRepository } from "./domain/organization-repository";
export { createOrganisasiModule, organisasiModule } from "./organisasi.factory";
