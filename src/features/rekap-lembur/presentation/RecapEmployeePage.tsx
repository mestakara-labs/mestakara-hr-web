"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleCheck, Clock, Download, Info, ReceiptText, type LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { ChevronLeft } from "lucide-react";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { displayClock, hoursLabel, rupiahLabel, signedHoursLabel, timeRangeLabel, type OvertimeCalculation } from "@/features/approval-lembur";
import { useLoad } from "@/hooks/useLoad";
import { currentMonthRange, dateRangeLabel } from "@/lib/date-range-rules";
import { ApiError } from "@/lib/http-client";
import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { OvertimeRecapEmployee, OvertimeRecapSource, RecapEmployeeItem } from "../domain/overtime-recap";
import { periodName } from "../domain/overtime-recap-rules";
import { rekapLemburModule } from "../rekap-lembur.factory";
import { REKAP_LEMBUR_URL } from "./RekapLemburPage";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const dayLabel = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** "1 jam × Rp20.592 + 1,5 jam × Rp27.456" dari rincian server (nilai per jam = tarif × pengali). */
function formulaText(calculation: OvertimeCalculation | null): string {
  if (!calculation || calculation.hourly_rate == null) return "-";
  const perHour = (multiplier: number) => rupiahLabel(Math.round(calculation.hourly_rate! * multiplier));
  const hours = (value: number) => `${value.toLocaleString("id-ID")} jam`;
  const parts = [`${hours(calculation.first_hour.hours)} × ${perHour(calculation.first_hour.multiplier)}`];
  if (calculation.next_hours.hours > 0) parts.push(`${hours(calculation.next_hours.hours)} × ${perHour(calculation.next_hours.multiplier)}`);
  return parts.join(" + ");
}

/**
 * Layar RINCIAN KARYAWAN Rekap Lembur (desain v2 "Rekap Lembur – Rincian Karyawan"):
 *
 *   [←] Rekap Lembur · Euis Komalasari                                                       [⤓ Unduh PDF]
 *       Periode 1–22 Nov 2026 · lembur yang dibayar di Daftar Upah
 *   ┌ Karyawan (NIK, No. Reg, Bidang, Subunit, Objek, Atasan) ┐   [Lembur Disetujui] [Jam Disetujui] [Total Biaya]
 *                                                                ⓘ 1 lembur lain masih Menunggu Verifikasi ...
 *                                                                ┌ Cara Hitung Biaya ┐
 *   ┌ Lembur per Tanggal (+ Total) ┐
 */
export function RecapEmployeePage({ employeeId }: { employeeId: string }) {
  const params = useSearchParams();
  const fallback = currentMonthRange();
  const from = DATE_PATTERN.test(params.get("date_from") ?? "") ? params.get("date_from")! : fallback.from;
  const to = DATE_PATTERN.test(params.get("date_to") ?? "") ? params.get("date_to")! : fallback.to;
  const { data, loading, error } = useLoad(() => rekapLemburModule.repository.employee(employeeId, from, to), [employeeId, from, to]);
  const [downloading, setDownloading] = useState(false);

  if (loading) return <PageLoading label="Memuat rincian lembur..." />;
  if (error || !data) return <PageError message={error ?? "Rincian lembur tidak ditemukan."} />;

  const periodLabel = dateRangeLabel({ from, to });

  async function downloadPdf() {
    setDownloading(true);
    try {
      const fileName = await rekapLemburModule.repository.exportEmployee(employeeId, from, to, "pdf", `Rekap Lembur ${data!.employee.name} ${from} sd ${to}.pdf`);
      toast.success("Unduh berhasil", { description: fileName });
    } catch (caught) {
      toast.error("Unduh gagal", { description: caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
            <Link href={REKAP_LEMBUR_URL} aria-label="Kembali ke Rekap Lembur">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <h1 className="typo-h3 text-fg-heading">Rekap Lembur · {data.employee.name}</h1>
            <p className="mt-1 typo-body-m text-fg-secondary">Periode {periodLabel} · lembur yang dibayar di Daftar Upah</p>
          </div>
        </div>
        <Button variant="outline" onClick={downloadPdf} disabled={downloading}>
          <Download />
          {downloading ? "Mengunduh..." : "Unduh PDF"}
        </Button>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_33rem]">
        <EmployeeCard data={data} />
        <div className="flex flex-col gap-4">
          <StatCards data={data} to={to} />
          {data.pending.count > 0 && (
            <p className="flex gap-2 rounded-xl bg-info-subtle p-3 typo-body-s text-fg-info">
              <Info className="mt-0.5 size-4 shrink-0" />
              {data.pending.count} lembur lain ({hoursLabel(data.pending.minutes)}) masih menunggu di Approval Lembur. Lembur itu belum
              dihitung di rekap ini.
            </p>
          )}
          <HowToCard calculation={data.items[0]?.calculation ?? null} />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lembur per Tanggal</CardTitle>
          <CardDescription>Lembur yang dibayar di Daftar Upah periode {periodLabel}: disetujui lewat Approval Lembur atau dari Unggah Lembur.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <ItemsTable items={data.items} />
        </CardContent>
      </Card>
    </div>
  );
}

function EmployeeCard({ data }: { data: OvertimeRecapEmployee }) {
  const employee = data.employee;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Karyawan</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <Avatar size="lg">
            {employee.photo_url && <AvatarImage src={employee.photo_url} alt={`Foto ${employee.name}`} />}
            <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <Link href={`/dashboard/karyawan/${employee.id}`} className="typo-label-l text-fg-link hover:underline">
              {employee.name}
            </Link>
            <p className="typo-body-s text-fg-secondary">{[formatOptionalPositionTitle(employee.position_title, employee.position_description), employee.work_group_name].filter(Boolean).join(" · ")}</p>
          </div>
          {employee.employment_status && (
            <Badge variant="info" dot={false}>
              {employee.employment_status.replace(/^Karyawan\s+/i, "")}
            </Badge>
          )}
        </div>
        <InfoPanel>
          <InfoRow label="NIK">{employee.nik}</InfoRow>
          <InfoRow label="No. Registrasi">{employee.registration_number}</InfoRow>
          <InfoRow label="Bidang">{employee.division_name}</InfoRow>
          <InfoRow label="Subunit">{employee.sub_unit?.name}</InfoRow>
          <InfoRow label="Objek Penempatan">{employee.placement_object_name}</InfoRow>
          <InfoRow label="Atasan">{employee.supervisor_name ?? data.items.find((item) => item.supervisor)?.supervisor?.name}</InfoRow>
        </InfoPanel>
      </CardContent>
    </Card>
  );
}

function StatCards({ data, to }: { data: OvertimeRecapEmployee; to: string }) {
  const requested = data.summary?.requested_minutes ?? data.items.reduce((sum, item) => sum + item.requested.duration_minutes, 0);
  const approved = data.summary?.approved_minutes ?? data.items.reduce((sum, item) => sum + item.approved.duration_minutes, 0);
  const costKnown = data.items.every((item) => item.cost != null);
  const cost = data.summary?.total_cost ?? (costKnown ? data.items.reduce((sum, item) => sum + (item.cost ?? 0), 0) : null);
  const requestedCount = data.summary?.requested_count;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <Stat icon={CircleCheck} tone="bg-success-subtle text-fg-success" label="Lembur Disetujui" value={`${data.items.length} kali`} note={countNote(data.items, requestedCount)} />
      <Stat
        icon={Clock}
        tone="bg-info-subtle text-fg-info"
        label="Jam Disetujui"
        value={hoursLabel(approved)}
        note={`dari ${hoursLabel(requested)} diajukan${approved !== requested ? ` · ${signedHoursLabel(approved - requested)}` : ""}`}
      />
      <Stat icon={ReceiptText} tone="bg-warning-subtle text-fg-warning" label="Total Biaya" value={rupiahLabel(cost)} note={`masuk Daftar Upah ${periodName(to.slice(0, 7))}`} />
    </div>
  );
}

function Stat({ icon: Icon, tone, label, value, note }: { icon: LucideIcon; tone: string; label: string; value: string; note: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
      <span className="flex items-center gap-2 typo-body-s text-fg-heading">
        <span className={`flex size-7 items-center justify-center rounded-full ${tone}`}>
          <Icon className="size-4" />
        </span>
        {label}
      </span>
      <span className="typo-h3 text-fg-heading tabular-nums">{value}</span>
      <span className="typo-body-s text-fg-tertiary">{note}</span>
    </div>
  );
}

/** Kartu Cara Hitung Biaya: tarif dasar, nilai jam ke-1, dan nilai jam berikutnya per jam (dari server). */
function HowToCard({ calculation }: { calculation: OvertimeCalculation | null }) {
  if (!calculation || calculation.hourly_rate == null) return null;
  const rate = calculation.hourly_rate;
  const boxes = [
    { label: "Tarif Dasar", value: `${rupiahLabel(rate)}/jam` },
    { label: `Jam ke-1 (${calculation.first_hour.multiplier.toLocaleString("id-ID")}×)`, value: rupiahLabel(Math.round(rate * calculation.first_hour.multiplier)) },
    { label: `Jam Berikutnya (${calculation.next_hours.multiplier.toLocaleString("id-ID")}×)`, value: `${rupiahLabel(Math.round(rate * calculation.next_hours.multiplier))}/jam` },
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cara Hitung Biaya</CardTitle>
        <CardDescription>Sesuai Pengaturan Lembur. Jam yang dihitung adalah jam disetujui, dicocokkan dengan absen pulang.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-2 sm:grid-cols-3">
        {boxes.map((box) => (
          <div key={box.label} className="rounded-lg bg-subtle px-3 py-2">
            <p className="typo-body-s text-fg-tertiary">{box.label}</p>
            <p className="typo-label-m text-fg-link">{box.value}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * Keterangan kartu Lembur Disetujui: "dari 3 pengajuan" (lewat Approval Lembur) + "9 tanpa pengajuan"
 * (Unggah Lembur Excel, input manual, rekomendasi DW).
 */
function countNote(items: RecapEmployeeItem[], requestedCount: number | undefined): string {
  const withoutRequest = items.filter((item) => item.source && item.source !== "mobile").length;
  const parts = [
    requestedCount != null && (requestedCount > 0 || withoutRequest === 0) ? `dari ${requestedCount} pengajuan` : null,
    withoutRequest > 0 ? `${withoutRequest} tanpa pengajuan` : null,
  ].filter(Boolean);
  return parts.length > 0 ? `${parts.join(" · ")} di periode ini` : "di periode ini";
}

/** Asal lembur tanpa pengajuan (kolom Disetujui Oleh). */
const SOURCE_LABEL: Record<Exclude<OvertimeRecapSource, "mobile">, string> = {
  import_excel: "Unggah Lembur (Excel)",
  manual: "Input manual",
  rekomendasi_sistem: "Rekomendasi sistem (DW)",
};

function ItemsTable({ items }: { items: RecapEmployeeItem[] }) {
  if (items.length === 0) {
    return <p className="py-8 text-center typo-body-s text-fg-tertiary">Belum ada lembur disetujui pada periode ini.</p>;
  }
  const requested = items.reduce((sum, item) => sum + item.requested.duration_minutes, 0);
  const approved = items.reduce((sum, item) => sum + item.approved.duration_minutes, 0);
  const costKnown = items.every((item) => item.cost != null);
  const cost = items.reduce((sum, item) => sum + (item.cost ?? 0), 0);

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <Table className="min-w-[64rem]">
        <TableHeader>
          <TableRow>
            <TableHead>Tanggal</TableHead>
            <TableHead>Jam Lembur</TableHead>
            <TableHead className="text-right">Jam Diajukan</TableHead>
            <TableHead className="text-right">Jam Disetujui</TableHead>
            <TableHead>Absen Pulang</TableHead>
            <TableHead>Perhitungan Biaya</TableHead>
            <TableHead className="text-right">Biaya</TableHead>
            <TableHead>Disetujui Oleh</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => (
            <TableRow key={item.id}>
              <TableCell className="whitespace-nowrap">
                <p>{dayLabel(item.date)}</p>
                {item.shift && (
                  <p className="typo-body-s text-fg-tertiary">
                    Shift {item.shift.name} {displayClock(item.shift.start)}–{displayClock(item.shift.end)}
                  </p>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap tabular-nums">{timeRangeLabel(item.approved)}</TableCell>
              <TableCell className="text-right whitespace-nowrap">{hoursLabel(item.requested.duration_minutes)}</TableCell>
              <TableCell className={`text-right whitespace-nowrap ${item.is_adjusted ? "text-fg-warning" : "text-fg-link"}`}>{hoursLabel(item.approved.duration_minutes)}</TableCell>
              <TableCell className="tabular-nums">{item.clock_out_at ? displayClock(item.clock_out_at) : "-"}</TableCell>
              <TableCell className="min-w-56 typo-body-s text-fg-secondary">{formulaText(item.calculation)}</TableCell>
              <TableCell className="text-right whitespace-nowrap text-fg-link">{rupiahLabel(item.cost)}</TableCell>
              <TableCell className="min-w-48">
                {item.source && item.source !== "mobile" ? (
                  <>
                    <p>{SOURCE_LABEL[item.source]}</p>
                    <p className="typo-body-s text-fg-tertiary">Tanpa pengajuan{item.overtime_type === "dw" ? " · Lembur DW" : ""}</p>
                  </>
                ) : (
                  <>
                    <p>{item.supervisor ? `${item.supervisor.name} (atasan)` : (item.approved_by?.name ?? "-")}</p>
                    <p className="typo-body-s text-fg-tertiary">
                      {item.is_adjusted
                        ? `Disesuaikan ${item.approved_by?.name ?? "Superadmin"} dari ${hoursLabel(item.requested.duration_minutes)}`
                        : `Diverifikasi ${item.approved_by?.name ?? "Superadmin"}`}
                    </p>
                  </>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell className="typo-label-m text-fg-link">Total</TableCell>
            <TableCell />
            <TableCell className="text-right typo-label-m text-fg-link">{hoursLabel(requested)}</TableCell>
            <TableCell className="text-right typo-label-m text-fg-link">{hoursLabel(approved)}</TableCell>
            <TableCell />
            <TableCell />
            <TableCell className="text-right typo-label-m text-fg-link">{costKnown ? rupiahLabel(cost) : "-"}</TableCell>
            <TableCell />
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
