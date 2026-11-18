/**
 * KONTRAK DATA STRUKTUR ORGANISASI: mengambil bagan organisasi.
 *
 * Halaman (presentation) hanya mengenal interface ini, tidak tahu datanya
 * diambil dari mana. Isinya disediakan oleh data/organization-api-repository.ts
 * dan dirangkai di organisasi.factory.ts.
 *
 *   Presentation ──► OrganizationRepository (di sini) ◄── organization-api-repository
 *
 * Konvensi semua repository:
 *   - AMBIL data (get) -> hasilnya isi `data` saja
 *   - gagal -> melempar `ApiError` (src/lib/http-client.ts)
 */
import type { OrganizationResource } from "./organization";

export interface OrganizationRepository {
  /** Bagan struktur organisasi lengkap. */
  get(): Promise<OrganizationResource>;
}
