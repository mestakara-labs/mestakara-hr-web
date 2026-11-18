/**
 * PINTU DEPAN FITUR MOOD & CURHAT (sinyal kesejahteraan dari absen mobile).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/mood`).
 */
export * from "./domain/mood-rules";
export * from "./domain/wellbeing";
export type { WellbeingRepository } from "./domain/wellbeing-repository";
export { createMoodModule, moodModule } from "./mood.factory";
