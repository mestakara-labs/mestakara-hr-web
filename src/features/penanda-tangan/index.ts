/**
 * PINTU DEPAN FITUR penanda-tangan.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/penanda-tangan`) atau dari
 * `@/features/penanda-tangan/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/signature-rules";
export * from "./domain/signature";
export type { SignatureRepository } from "./domain/signature-repository";
export { createPenandaTanganModule, penandaTanganModule } from "./penanda-tangan.factory";
