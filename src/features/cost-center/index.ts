/**
 * PINTU DEPAN FITUR cost-center.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/cost-center`) atau dari
 * `@/features/cost-center/ui` (komponen tampilan), tidak boleh langsung ke data/ atau presentation/.
 */
export * from "./domain/cost-center";
export type { CostCenterRepository } from "./domain/cost-center-repository";
export { createCostCenterModule, costCenterModule } from "./cost-center.factory";
