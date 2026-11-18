/**
 * PINTU DEPAN FITUR kategori-objek.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/kategori-objek`) atau dari
 * `@/features/kategori-objek/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/placement-category";
export type { PlacementCategoryRepository } from "./domain/placement-category-repository";
export { createKategoriObjekModule, kategoriObjekModule } from "./kategori-objek.factory";
