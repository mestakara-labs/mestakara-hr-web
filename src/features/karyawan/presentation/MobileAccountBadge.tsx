import { Badge } from "@mestakara/ui/badge";

import type { EmployeeProfileResource } from "../domain/employee";

type Status = NonNullable<EmployeeProfileResource["mobile_account"]>["status"] | "none";

/** Teks status akun mobile di Data Karyawan (sama dengan menu Akun & Perangkat). */
export const MOBILE_ACCOUNT_LABEL: Record<Status, string> = {
  active: "Aktif",
  never_logged_in: "Belum Login",
  awaiting_device: "Menunggu HP Baru",
  inactive: "Nonaktif",
  none: "Belum Ada",
};

export const MOBILE_ACCOUNT_TONE: Record<Status, "success" | "warning" | "info" | "neutral"> = {
  active: "success",
  never_logged_in: "warning",
  awaiting_device: "info",
  inactive: "neutral",
  none: "neutral",
};

/** Label status akun mobile satu karyawan (untuk accessor tabel). */
export function mobileAccountLabel(employee: EmployeeProfileResource): string {
  return MOBILE_ACCOUNT_LABEL[employee.mobile_account?.status ?? "none"];
}

/** Badge kolom "Akun Mobile" di tabel karyawan. */
export function MobileAccountBadge({ employee }: { employee: EmployeeProfileResource }) {
  const status = employee.mobile_account?.status ?? "none";
  return <Badge variant={MOBILE_ACCOUNT_TONE[status]}>{MOBILE_ACCOUNT_LABEL[status]}</Badge>;
}
