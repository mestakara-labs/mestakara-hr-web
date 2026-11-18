/**
 * DATA BAGAN STRUKTUR ORGANISASI (GET /api/organization).
 */
import type { PositionResource } from "@/features/jabatan";

/** Isi `data` dari GET /api/organization */
export interface OrganizationResource {
  /** Nomor SK dasar struktur organisasi */
  decree_number: string;
  /** Tanggal SK, format "YYYY-MM-DD" */
  decree_date: string;
  positions: PositionResource[];
}
