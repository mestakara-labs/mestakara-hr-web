/**
 * PINTU DEPAN FITUR BIDANG.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/bidang`),
 * tidak boleh langsung ke data/ atau presentation/ milik fitur ini.
 *
 *   import { bidangModule, type DivisionResource } from "@/features/bidang";
 */
export type { DivisionPayload, DivisionResource } from "./domain/division";
export type { DivisionRepository } from "./domain/division-repository";
export { bidangModule, createBidangModule } from "./bidang.factory";
