/**
 * PINTU DEPAN FITUR APPROVAL LEMBUR (lembur dari aplikasi mobile, desain v2 Bagian G).
 *
 * Fitur lain HANYA boleh mengimpor dari sini (`@/features/approval-lembur`).
 */
export * from "./domain/overtime-request";
export * from "./domain/overtime-request-rules";
export type { OvertimeRequestRepository } from "./domain/overtime-request-repository";
export { approvalLemburModule, createApprovalLemburModule } from "./approval-lembur.factory";
