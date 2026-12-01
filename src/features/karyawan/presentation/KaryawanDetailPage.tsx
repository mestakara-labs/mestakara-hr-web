"use client";

import Link from "next/link";
import { BriefcaseBusiness, CakeSlice, CalendarClock, CalendarSearch, ChevronLeft, Hourglass, Pencil } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mestakara/ui/tabs";

import { NumberCard } from "@/components/shared/NumberCard";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { PayrollHistorySections } from "@/features/daftar-upah/ui";
import { EmployeeAttendanceHistory, employeeAttendanceHref } from "@/features/rekap-hadir/ui";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { BrmLevelBadge } from "@/features/jabatan/ui";
import { EmployeeContactButtons } from "@/features/organisasi/ui";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatMonths, getAgeInMonths } from "@/lib/date";
import { hasRetirement } from "../domain/employee-rules";
import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";
import { jabatanKaryawanModule } from "@/features/jabatan-karyawan";
import type { EmployeeProfileResource } from "../domain/employee";
import { karyawanModule } from "../karyawan.factory";

import { StatusHistoryTab } from "./detail/StatusHistoryTab";
import { BankCostCenterTab } from "./detail/BankCostCenterTab";
import { EmployeeActiveStatusBadge } from "./EmployeeActiveStatusBadge";
import { BiodataTab } from "./detail/BiodataTab";
import { EducationHistoryTab } from "./detail/EducationHistoryTab";
import { FamilyHistoryTab } from "./detail/FamilyHistoryTab";
import { MobileAccountTab } from "./detail/MobileAccountTab";
import { PositionHistoryTab } from "./detail/PositionHistoryTab";
import { getEmployeeRetirement } from "../domain/employee-retirement";
import { RetirementStatusBadge } from "./RetirementStatusBadge";

const LIST_URL = "/dashboard/karyawan";

/**
 * Halaman DETAIL KARYAWAN (hanya lihat; ubah lewat tombol Edit):
 *
 *   [←] (Foto) Nama Karyawan  [Tetap]                                  [✎ Edit]
 *       NIK 20230028 · Pelaksana House Keeping     [Telepon][Email][WhatsApp]
 *   [Jabatan Sekarang] [Usia] [Masa Kerja] [Pensiun]      (lihat SummaryCards)
 *   [Biodata] [Status Kerja] [Pendidikan 4] [Data Batih 2] [Histori Jabatan 2] [Histori Absensi] [Histori Upah]
 *   [Rekening & Cost Center] [Akun Mobile]                                           (urutan tab desain v2 Bagian K)
 *
 * Histori Absensi (hak rekap-hadir.lihat) = kalender + daftar kehadiran dari Rekap Daftar Hadir (EmployeeAttendanceHistory).
 * Histori Upah (hak upah.kelola) = tren + daftar upah per periode dari Daftar Upah (PayrollHistorySections).
 * Isi tab baru dimuat saat tabnya dibuka (TabsContent hanya merender tab aktif).
 *
 * Data karyawan dari karyawanModule.repository.get(id); histori jabatan dari
 * jabatanKaryawanModule.repository.list({ employee_id: id }).
 */
export function KaryawanDetailPage({ id }: { id: string }) {
  const { can } = useAuth();
  const employeeRequest = useLoad(() => karyawanModule.repository.get(id), [id]);
  const historyRequest = useLoad(() => jabatanKaryawanModule.repository.list({ employee_id: id }), [id]);

  if (employeeRequest.loading) return <PageLoading label="Memuat data karyawan..." />;
  const employee = employeeRequest.data;
  if (employeeRequest.error || !employee) {
    return <PageError message={employeeRequest.error ?? "Karyawan tidak ditemukan."} />;
  }

  const assignments = historyRequest.data ?? [];

  return (
    <div className="flex w-full flex-col gap-5">
      <DetailHeader employee={employee} />
      <SummaryCards employee={employee} />

      <Card>
        <CardContent>
          <Tabs defaultValue="biodata">
            <TabsList variant="line" className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="biodata">Biodata</TabsTrigger>
              <TabsTrigger value="status">Status Kerja</TabsTrigger>
              <TabsTrigger value="pendidikan">
                <TabLabel label="Pendidikan" count={employee.educations.length} />
              </TabsTrigger>
              <TabsTrigger value="batih">
                <TabLabel label="Data Batih" count={employee.family_members.length} />
              </TabsTrigger>
              <TabsTrigger value="jabatan">
                <TabLabel label="Histori Jabatan" count={assignments.length} />
              </TabsTrigger>
              {can(ABILITY.attendanceRecapView) && <TabsTrigger value="absensi">Histori Absensi</TabsTrigger>}
              {can(ABILITY.wageManage) && <TabsTrigger value="upah">Histori Upah</TabsTrigger>}
              <TabsTrigger value="rekening">Rekening & Cost Center</TabsTrigger>
              <TabsTrigger value="akun-mobile">Akun Mobile</TabsTrigger>
            </TabsList>

            <TabsContent value="biodata" className="pt-5">
              <BiodataTab employee={employee} />
            </TabsContent>
            <TabsContent value="status" className="pt-5">
              <StatusHistoryTab employeeId={employee.id} />
            </TabsContent>
            <TabsContent value="pendidikan" className="pt-5">
              <EducationHistoryTab educations={employee.educations} />
            </TabsContent>
            <TabsContent value="batih" className="pt-5">
              <FamilyHistoryTab members={employee.family_members} />
            </TabsContent>
            <TabsContent value="jabatan" className="pt-5">
              {historyRequest.loading ? (
                <PageLoading label="Memuat histori jabatan..." />
              ) : historyRequest.error ? (
                <PageError message={historyRequest.error} />
              ) : (
                <PositionHistoryTab assignments={assignments} />
              )}
            </TabsContent>
            {can(ABILITY.attendanceRecapView) && (
              <TabsContent value="absensi" className="pt-5">
                <EmployeeAttendanceHistory
                  employeeId={employee.id}
                  backHref={`/dashboard/karyawan/${employee.id}`}
                  recordsAction={
                    <Button variant="outline" size="sm" asChild>
                      <Link href={employeeAttendanceHref(employee.id)}>
                        <CalendarSearch />
                        Lihat di Rekap Daftar Hadir
                      </Link>
                    </Button>
                  }
                />
              </TabsContent>
            )}
            {can(ABILITY.wageManage) && (
              <TabsContent value="upah" className="pt-5">
                <PayrollHistorySections employeeId={employee.id} />
              </TabsContent>
            )}
            <TabsContent value="rekening" className="pt-5">
              <BankCostCenterTab employee={employee} onChanged={employeeRequest.reload} />
            </TabsContent>
            <TabsContent value="akun-mobile" className="pt-5">
              <MobileAccountTab employee={employee} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

/** Baris judul: tombol kembali, foto, nama, status, NIK & jabatan, tombol kontak, dan tombol Edit. */
function DetailHeader({ employee }: { employee: EmployeeProfileResource }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
          <Link href={LIST_URL} aria-label="Kembali">
            <ChevronLeft />
          </Link>
        </Button>
        <Avatar size="lg" className="data-[size=lg]:size-16">
          {employee.photo_url && <AvatarImage src={employee.photo_url} alt={`Foto ${employee.name}`} />}
          <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="typo-h3 text-fg-heading">{employee.name}</h1>
            <Badge variant="neutral" dot={false}>
              {employee.employment_status.replace("Karyawan ", "")}
            </Badge>
            <EmployeeActiveStatusBadge status={employee.active_status} />
          </div>
          <p className="mt-1 typo-body-m text-fg-secondary">
            NIK {employee.nik ?? "-"} ·{" "}
            {formatOptionalPositionTitle(employee.position?.title, employee.position?.description) ?? "Belum ditempatkan"}
          </p>
          <div className="-ml-2 mt-1">
            <EmployeeContactButtons
              employee={{
                name: employee.name,
                phone: employee.phone ?? "",
                // Nomor yang kosong ("") -> tombolnya tidak tampil
                whatsapp: employee.whatsapp ?? "",
                email: employee.email ?? "",
              }}
            />
          </div>
        </div>
      </div>

      <Button variant="outline" asChild>
        <Link href={`${LIST_URL}/${employee.id}/edit`}>
          <Pencil />
          Edit
        </Link>
      </Button>
    </div>
  );
}

/** Keterangan kartu Masa Kerja, mis. "Masuk 1 Jan 2017 · nonaktif sejak 1 Okt 2026". */
function serviceNote(employee: EmployeeProfileResource): string {
  if (!employee.hire_date) return "Tanggal masuk belum diisi";
  const since = `Masuk ${formatDate(employee.hire_date)}`;
  if (employee.inactive_since) return `${since} · nonaktif sejak ${formatDate(employee.inactive_since)}`;
  return `${since} · masa nonaktif tidak dihitung`;
}

/** Keterangan kartu Pensiun kalau tanggal pensiunnya tidak ditampilkan. */
function retirementEmptyNote(employee: EmployeeProfileResource): string {
  if (!hasRetirement(employee.employment_status)) return "Hanya karyawan Tetap yang punya masa pensiun";
  if (!employee.position) return "Ditampilkan setelah karyawan ditempatkan";
  return "Tanggal lahir belum diisi";
}

/**
 * Empat kartu ringkasan (gaya sama dengan kartu statistik di halaman Data Karyawan):
 *   Jabatan Sekarang | Usia | Masa Kerja | Pensiun
 */
function SummaryCards({ employee }: { employee: EmployeeProfileResource }) {
  const retirement = getEmployeeRetirement(employee);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <NumberCard
        title="Jabatan Sekarang"
        icon={BriefcaseBusiness}
        textValue
        value={
          formatOptionalPositionTitle(employee.position?.title, employee.position?.description) ?? (
            <span className="text-fg-tertiary">Belum ditempatkan</span>
          )
        }
        note={
          employee.position ? (
            <BrmLevelBadge level={employee.position.brm_level} />
          ) : (
            "Penempatan lewat menu Mutasi & Penempatan"
          )
        }
      />
      <NumberCard
        title="Usia"
        icon={CakeSlice}
        textValue
        value={employee.birth_date ? formatMonths(getAgeInMonths(employee.birth_date)) : "-"}
        note={employee.birth_date ? `Lahir ${formatDate(employee.birth_date)}` : "Tanggal lahir belum diisi"}
      />
      <NumberCard
        title="Masa Kerja"
        icon={CalendarClock}
        textValue
        // Masa kerja dihitung server dari masa AKTIF saja (masa nonaktif tidak dihitung).
        value={employee.hire_date ? formatMonths(employee.service_months) : "-"}
        note={serviceNote(employee)}
      />
      <NumberCard
        title="Pensiun"
        icon={Hourglass}
        textValue
        value={retirement ? formatDate(retirement.date) : <span className="text-fg-tertiary">-</span>}
        note={
          retirement ? (
            <span className="flex flex-wrap items-center gap-2">
              <RetirementStatusBadge period={retirement.period} />
              usia pensiun {retirement.age} tahun
            </span>
          ) : (
            retirementEmptyNote(employee)
          )
        }
      />
    </div>
  );
}

/** Judul tab + jumlah datanya, mis. "Data Batih (2)". */
function TabLabel({ label, count }: { label: string; count: number }) {
  return (
    <span className="flex items-center gap-1.5">
      {label}
      {count > 0 && <span className="rounded-full bg-subtle px-1.5 typo-label-s text-fg-secondary">{count}</span>}
    </span>
  );
}
