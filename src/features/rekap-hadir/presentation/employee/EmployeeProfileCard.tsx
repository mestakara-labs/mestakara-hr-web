import Link from "next/link";
import { UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { AttendanceCalendar } from "../../domain/employee-attendance";

/** "Karyawan Casual" -> "Casual" untuk lencana singkat. */
const shortStatus = (status: string | null) => status?.replace(/^Karyawan\s+/i, "") ?? null;

/**
 * KARTU KARYAWAN di Detail Absensi Karyawan:
 *
 *   (SR) Siti Rahmawati [Casual]                                  [👤 Lihat Profil Karyawan]
 *        NIK 2026010112 · No. Registrasi 0107015
 *   Jabatan | Bidang | Subunit | Objek Penempatan | Regu | Atasan
 */
export function EmployeeProfileCard({ employee }: { employee: AttendanceCalendar["employee"] }) {
  const facts: [string, string | null][] = [
    ["Jabatan", formatOptionalPositionTitle(employee.position_title, employee.position_description)],
    ["Bidang", employee.division_name],
    ["Subunit", employee.sub_unit?.name ?? null],
    ["Objek Penempatan", employee.placement_object_name],
    ["Regu", employee.work_group_name],
    ["Atasan", employee.supervisor_name],
  ];
  const ids = [employee.nik ? `NIK ${employee.nik}` : null, employee.registration_number ? `No. Registrasi ${employee.registration_number}` : null]
    .filter(Boolean)
    .join(" · ");

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar size="lg">
            {employee.photo_url && <AvatarImage src={employee.photo_url} alt={`Foto ${employee.name}`} />}
            <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="typo-label-l text-fg-brand">{employee.name}</span>
              {employee.employment_status && (
                <Badge variant="premium" dot={false}>
                  {shortStatus(employee.employment_status)}
                </Badge>
              )}
            </div>
            {ids && <p className="typo-body-s text-fg-tertiary">{ids}</p>}
          </div>
          <Button variant="outline" asChild>
            <Link href={`/dashboard/karyawan/${employee.id}`}>
              <UserRound />
              Lihat Profil Karyawan
            </Link>
          </Button>
        </div>
        <dl className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="typo-body-s text-fg-tertiary">{label}</dt>
              <dd className="truncate typo-body-m text-fg-primary">{value ?? "-"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
