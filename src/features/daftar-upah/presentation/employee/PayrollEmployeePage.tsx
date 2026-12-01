"use client";

import Link from "next/link";
import { ChevronLeft, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { PayrollHistoryEmployee } from "../../domain/payroll-history";
import { DAFTAR_UPAH_URL } from "../DaftarUpahTabs";
import { capitalize, rupiah } from "./payroll-format";
import { PayrollHistorySections } from "./PayrollHistorySections";

/**
 * Halaman DETAIL UPAH KARYAWAN (desain v2 "Daftar Upah – Detail Upah Karyawan (klik nama)"):
 *
 *   [←] Detail Upah · Siti Nurhaliza
 *       Barista · F&B Gunung Mas · Agrowisata Gunung Mas
 *   [Kartu karyawan: Jenis Upah | HKE | Kelompok Daftar Upah | Cost Center | Rekening | Subunit]
 *   [Tren Upah Diterima]
 *   [Daftar Upah per Periode]  -> pop up Rincian Upah
 */
export function PayrollEmployeePage({ employeeId }: { employeeId: string }) {
  return (
    <div className="flex w-full flex-col gap-5">
      <PayrollHistorySections
        employeeId={employeeId}
        header={(employee) => (
          <>
            <div className="flex items-start gap-3">
              <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
                <Link href={DAFTAR_UPAH_URL} aria-label="Kembali ke Daftar Upah">
                  <ChevronLeft />
                </Link>
              </Button>
              <div>
                <h1 className="typo-h3 text-fg-heading">Detail Upah · {employee.name}</h1>
                <p className="mt-1 typo-body-m text-fg-secondary">
                  {[formatOptionalPositionTitle(employee.position_title, employee.position_description), employee.work_group_name, employee.sub_unit?.name].filter(Boolean).join(" · ") || "-"}
                </p>
              </div>
            </div>
            <PayrollEmployeeCard employee={employee} />
          </>
        )}
      />
    </div>
  );
}

/** Kartu karyawan Detail Upah: identitas + jenis upah, HKE, kelompok, cost center, rekening, subunit. */
export function PayrollEmployeeCard({ employee }: { employee: PayrollHistoryEmployee }) {
  const rate = employee.daily_rate != null ? `${rupiah(employee.daily_rate)}/hari` : employee.base_salary != null ? `${rupiah(employee.base_salary)}/bulan` : null;
  const facts: [string, string | null][] = [
    ["Jenis Upah", [capitalize(employee.wage_type), rate].filter(Boolean).join(" · ")],
    ["HKE", employee.work_days != null ? `${employee.work_days} hari` : null],
    ["Kelompok Daftar Upah", employee.payroll_group_name],
    ["Cost Center", [employee.cost_center_code, employee.cost_center_name].filter(Boolean).join(" · ") || null],
    ["Rekening", employee.bank?.name ? `${employee.bank.name} ${employee.bank.account_masked ?? ""}`.trim() : null],
    ["Subunit", employee.sub_unit?.name ?? null],
  ];
  const ids = [employee.registration_number ? `No. Registrasi ${employee.registration_number}` : null, formatOptionalPositionTitle(employee.position_title, employee.position_description), employee.work_group_name]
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
                <Badge variant="info" dot={false}>
                  {employee.employment_status.replace(/^Karyawan\s+/i, "")}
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
              <dd className="typo-body-m text-fg-primary">{value || "-"}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
