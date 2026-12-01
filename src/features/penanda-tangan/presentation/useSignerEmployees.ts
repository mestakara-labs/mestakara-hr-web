"use client";

import { useLoad } from "@/hooks/useLoad";
import { currentPeriod, toPeriodParam } from "@/lib/period-rules";
import { karyawanModule } from "@/features/karyawan";
import { formatOptionalPositionTitle } from "@/features/jabatan";

/**
 * Calon penanda tangan dari DAFTAR KARYAWAN: semua karyawan yang aktif sekarang.
 *
 *   const { options, positionOf, loading } = useSignerEmployees();
 *   options      -> pilihan untuk SearchSelect: { value: id, label: nama, hint: "No. Reg · Jabatan" }
 *   positionOf() -> jabatan karyawan untuk ditampilkan (jabatan tidak bisa diubah di pengaturan)
 */
export function useSignerEmployees() {
  const period = toPeriodParam(currentPeriod());
  const { data: employees, loading } = useLoad(() => karyawanModule.repository.list({ period }), [period]);

  const active = (employees ?? []).filter((employee) => employee.active_status === "Aktif");
  const options = active.map((employee) => ({
    value: employee.id,
    label: employee.name,
    hint: [employee.registration_number, formatOptionalPositionTitle(employee.position?.title, employee.position?.description)]
      .filter(Boolean)
      .join(" · "),
  }));

  /** Jabatan karyawan, "-" kalau belum ditempatkan atau tidak ditemukan. */
  function positionOf(employeeId: string): string {
    const position = active.find((employee) => employee.id === employeeId)?.position;
    return formatOptionalPositionTitle(position?.title, position?.description) ?? "-";
  }

  return { options, positionOf, loading };
}
