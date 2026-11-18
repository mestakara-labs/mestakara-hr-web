/**
 * PINTU DEPAN FITUR ABSEN BERTANDA (absen mobile yang perlu ditinjau).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/absen-bertanda`).
 */
export * from "./domain/flagged-attendance";
export * from "./domain/flagged-attendance-rules";
export type { FlaggedAttendanceRepository } from "./domain/flagged-attendance-repository";
export { absenBertandaModule, createAbsenBertandaModule } from "./absen-bertanda.factory";
