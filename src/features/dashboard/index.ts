/**
 * PINTU DEPAN FITUR dashboard.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/dashboard`),
 * tidak boleh langsung ke data/ atau presentation/ milik fitur ini.
 * Bentuk data dasbor tetap di src/types/api/dashboard.ts (dipakai bersama).
 *
 *   import { dashboardModule } from "@/features/dashboard";
 */
export type { DashboardRepository } from "./domain/dashboard-repository";
export { createDashboardModule, dashboardModule } from "./dashboard.factory";
