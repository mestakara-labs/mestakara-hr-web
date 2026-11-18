/**
 * PINTU DEPAN FITUR analitik.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/analitik`) atau dari
 * `@/features/analitik/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/analytics-rules";
export * from "./domain/analytics";
export type { AnalyticsRepository } from "./domain/analytics-repository";
export { analitikModule, createAnalitikModule } from "./analitik.factory";
