/**
 * PINTU DEPAN TAMPILAN fitur jabatan-karyawan: komponen / hook / alat bantu form yang
 * memang dipakai fitur lain. Tipe, aturan, dan repository ada di pintu depan utama (index.ts).
 */
export { AssignmentPeriodBadge } from "./presentation/AssignmentPeriodBadge";
export { AssignmentStatusBadge } from "./presentation/AssignmentStatusBadge";
export { PlacementFields } from "./presentation/PlacementFields";
export type { PlacementValues } from "./presentation/PlacementFields";
export { SupervisorHistorySheet } from "./presentation/SupervisorHistorySheet";
export {
  assignmentPositionLabel,
  keepObjectIfAvailable,
  supervisorPositionLabel,
  toObjectOptions,
  toSignerOptions,
  toSubUnitOptions,
  withStatus,
} from "./presentation/assignment-options";
