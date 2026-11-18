/**
 * PINTU DEPAN FITUR LOG AUDIT.
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/log-audit`).
 */
export type { AuditLogChange, AuditLogPage, AuditLogQuery, AuditLogResource } from "./domain/audit-log";
export * from "./domain/audit-log-rules";
export type { AuditLogRepository } from "./domain/audit-log-repository";
export { createLogAuditModule, logAuditModule } from "./log-audit.factory";
