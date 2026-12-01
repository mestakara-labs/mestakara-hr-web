"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Button } from "@mestakara/ui/button";

import { normalizeDateRange, type DateRange } from "@/lib/date-range-rules";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { REKAP_HADIR_URL } from "../manual/TambahAbsenPage";
import { EmployeeAttendanceHistory } from "./EmployeeAttendanceHistory";
import { EmployeeProfileCard } from "./EmployeeProfileCard";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Rentang dari alamat (?date_from=&date_to=, dibawa dari Rekap Daftar Hadir); null = bawaan bulan berjalan. */
function rangeFromParams(params: URLSearchParams): DateRange | undefined {
  const from = params.get("date_from") ?? "";
  const to = params.get("date_to") ?? "";
  return DATE_PATTERN.test(from) && DATE_PATTERN.test(to) ? normalizeDateRange({ from, to }) : undefined;
}

/**
 * Halaman DETAIL ABSENSI KARYAWAN (desain v2 "Rekap Daftar Hadir – Detail Absensi Karyawan (klik nama)"):
 *
 *   [←] Detail Absensi · Siti Rahmawati
 *       Pemetik Teh · Regu Petik A · Kebun Kertamanah
 *   [Kartu karyawan + Lihat Profil Karyawan]
 *   [Kalender Kehadiran]
 *   [Daftar Kehadiran]
 */
export function EmployeeAttendancePage({ employeeId }: { employeeId: string }) {
  const searchParams = useSearchParams();
  const initialRange = rangeFromParams(searchParams);
  const query = searchParams.toString();
  const selfHref = `${REKAP_HADIR_URL}/${employeeId}${query ? `?${query}` : ""}`;

  return (
    <div className="flex w-full flex-col gap-5">
      <EmployeeAttendanceHistory
        employeeId={employeeId}
        initialRange={initialRange}
        backHref={selfHref}
        header={(employee) => (
          <>
            <div className="flex items-start gap-3">
              <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
                <Link href={REKAP_HADIR_URL} aria-label="Kembali ke Rekap Daftar Hadir">
                  <ChevronLeft />
                </Link>
              </Button>
              <div>
                <h1 className="typo-h3 text-fg-heading">Detail Absensi · {employee.name}</h1>
                <p className="mt-1 typo-body-m text-fg-secondary">
                  {[formatOptionalPositionTitle(employee.position_title, employee.position_description), employee.work_group_name, employee.sub_unit?.name].filter(Boolean).join(" · ") || "-"}
                </p>
              </div>
            </div>
            <EmployeeProfileCard employee={employee} />
          </>
        )}
      />
    </div>
  );
}
