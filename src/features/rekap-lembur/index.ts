/**
 * PINTU DEPAN FITUR REKAP LEMBUR (lembur disetujui per periode, desain v2 Bagian I).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/rekap-lembur`).
 */
export * from "./domain/overtime-recap";
export * from "./domain/overtime-recap-rules";
export type { OvertimeRecapRepository } from "./domain/overtime-recap-repository";
export { createRekapLemburModule, rekapLemburModule } from "./rekap-lembur.factory";
