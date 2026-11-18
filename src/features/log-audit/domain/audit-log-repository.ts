/**
 * KONTRAK DATA LOG AUDIT (hanya baca, khusus Admin SDM).
 *
 *   Presentation ──► AuditLogRepository (di sini) ◄── audit-log-api-repository
 *
 * AMBIL data -> isi `data` saja; gagal -> melempar `ApiError`.
 */
import type { AuditLogPage, AuditLogQuery } from "./audit-log";

export interface AuditLogRepository {
  /** Satu halaman catatan sesuai saringan, terbaru di atas. */
  list(query: AuditLogQuery): Promise<AuditLogPage>;
}
