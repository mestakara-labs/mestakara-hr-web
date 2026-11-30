/**
 * PINTU DEPAN FITUR konversi-finger-print.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/konversi-finger-print`),
 * tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/fingerprint-conversion";
export * from "./domain/fingerprint-rules";
export * from "./domain/machine-id-mapping";
export type { ConversionRepository } from "./domain/conversion-repository";
export type { MappingRepository } from "./domain/mapping-repository";
export { createKonversiFingerPrintModule, konversiFingerPrintModule } from "./konversi-finger-print.factory";
