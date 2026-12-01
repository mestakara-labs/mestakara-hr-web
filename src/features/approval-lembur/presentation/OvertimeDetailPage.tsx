"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, Clock, TriangleAlert, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@mestakara/ui/card";

import { ApprovalTimeline } from "@/components/shared/ApprovalTimeline";
import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";
import { formatDateTime } from "@/lib/date";
import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { OvertimeCalculation, OvertimeDetail } from "../domain/overtime-request";
import {
  canDecide,
  displayClock,
  exceedsClockOut,
  hoursLabel,
  overtimeStatusBadge,
  replacedLabel,
  REJECT_REASON_OPTIONS,
  rupiahLabel,
  timeRangeLabel,
} from "../domain/overtime-request-rules";
import { approvalLemburModule } from "../approval-lembur.factory";
import { AdjustOvertimeDialog } from "./AdjustOvertimeDialog";
import { APPROVAL_LEMBUR_URL } from "./ApprovalLemburPage";
import { CalculationBreakdown } from "./CalculationBreakdown";
import { ApproveOvertimeDialog, RejectOvertimeDialog } from "./DecisionDialogs";

const dayLabel = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/**
 * Halaman DETAIL LEMBUR (desain v2 "Approval Lembur – Detail & Penyesuaian Jam"):
 *
 *   [←] Lembur · Euis Komalasari                              [✕ Tolak] [🕒 Sesuaikan Lembur] [✓ Setujui 3 Jam]
 *       Diajukan dari aplikasi Sen, 9 Nov 2026 17.20 · No. LB-2026-11-0031
 *   ┌ Pengaju ┐                                       ┌ Perhitungan Biaya (jam diajukan) ┐
 *   ┌ Rincian Pengajuan ┐                             ┌ Riwayat ┐
 *   ⚠ Jam yang diajukan melewati absen pulang (16.38). Klik Sesuaikan Lembur ...
 */
export function OvertimeDetailPage({ id }: { id: string }) {
  const { can } = useAuth();
  const { data: request, loading, error, reload } = useLoad(() => approvalLemburModule.repository.get(id), [id]);
  const [dialog, setDialog] = useState<"none" | "adjust" | "approve" | "reject">("none");

  if (loading) return <PageLoading label="Memuat lembur..." />;
  if (error || !request) return <PageError message={error ?? "Pengajuan lembur tidak ditemukan."} />;

  const badge = overtimeStatusBadge(request);
  const pending = canDecide(request.status);
  const tooLate = exceedsClockOut(request.requested.end, request.clock_out_at);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
            <Link href={APPROVAL_LEMBUR_URL} aria-label="Kembali ke Approval Lembur">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <h1 className="typo-h3 text-fg-heading">Lembur · {request.employee.name}</h1>
            <p className="mt-1 typo-body-m text-fg-secondary">
              {request.submitted_at ? `Diajukan dari aplikasi ${formatDateTime(request.submitted_at)} · ` : ""}No. {request.number}
            </p>
          </div>
        </div>
        {pending && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className="border-danger text-fg-danger" onClick={() => setDialog("reject")}>
              <X />
              Tolak
            </Button>
            {can(ABILITY.overtimeAdjust) && (
              <Button variant="outline" onClick={() => setDialog("adjust")}>
                <Clock />
                Sesuaikan Lembur
              </Button>
            )}
            <Button onClick={() => setDialog("approve")}>
              <Check />
              Setujui {hoursLabel(request.requested.duration_minutes)}
            </Button>
          </div>
        )}
      </div>

      {request.status === "approved" && request.replaced && (
        <p className="flex gap-2 rounded-xl bg-warning-subtle p-3 typo-body-s text-fg-warning">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          {replacedLabel(request.replaced, formatDateTime)}. Yang berlaku data terakhir, jadi jam yang disetujui di sini
          tidak dihitung lagi di rekap, upah, dan biaya disetujui. Lihat lembur yang berlaku di Unggah Lembur.
        </p>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Pengaju</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Avatar size="lg">
                {request.employee.photo_url && <AvatarImage src={request.employee.photo_url} alt={`Foto ${request.employee.name}`} />}
                <AvatarFallback>{getInitials(request.employee.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="typo-label-l text-fg-link">{request.employee.name}</p>
                <p className="typo-body-s text-fg-secondary">
                  {[
                    request.employee.nik && `NIK ${request.employee.nik}`,
                    formatOptionalPositionTitle(request.employee.position_title, request.employee.position_description),
                    request.employee.work_group_name,
                    request.employee.sub_unit?.name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Badge variant={badge.tone}>{badge.label}</Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rincian Pengajuan</CardTitle>
            </CardHeader>
            <CardContent>
              <InfoPanel>
                <InfoRow label="Tanggal">{dayLabel(request.date)}</InfoRow>
                <InfoRow label="Jam Diajukan">
                  {timeRangeLabel(request.requested)} ({hoursLabel(request.requested.duration_minutes)})
                </InfoRow>
                {request.approved && (
                  <InfoRow label="Jam Disetujui">
                    <span className={request.is_adjusted ? "text-fg-warning" : undefined}>
                      {timeRangeLabel(request.approved)} ({hoursLabel(request.approved.duration_minutes)})
                      {request.is_adjusted ? " · disesuaikan" : ""}
                    </span>
                  </InfoRow>
                )}
                <InfoRow label="Shift Hari Itu">
                  {request.shift ? `${request.shift.name} ${displayClock(request.shift.start)}–${displayClock(request.shift.end)}` : null}
                </InfoRow>
                <InfoRow label="Alasan Lembur">{request.reason}</InfoRow>
                <InfoRow label="Persetujuan Atasan">
                  {request.supervisor ? <SupervisorText request={request} /> : null}
                </InfoRow>
                <InfoRow label="Bukti Absen">{request.clock_out_at ? `Absen pulang ${displayClock(request.clock_out_at)}` : "Belum ada absen pulang"}</InfoRow>
                {request.adjustment && (
                  <InfoRow label="Penyesuaian">
                    {request.adjustment.reason}
                    {request.adjustment.adjusted_by ? ` · ${request.adjustment.adjusted_by.name}` : ""} · {formatDateTime(request.adjustment.adjusted_at)}
                    {request.adjustment.note_for_employee && <span className="block typo-body-s text-fg-tertiary">“{request.adjustment.note_for_employee}”</span>}
                  </InfoRow>
                )}
                {request.reject && (
                  <InfoRow label="Alasan Ditolak">
                    {REJECT_REASON_OPTIONS.find((option) => option.value === request.reject?.reason_code)?.label ?? "Ditolak"}
                    {request.reject.reason ? ` · ${request.reject.reason}` : ""}
                  </InfoRow>
                )}
              </InfoPanel>
            </CardContent>
          </Card>

          {pending && tooLate && (
            <p className="flex gap-2 rounded-xl bg-warning-subtle p-3 typo-body-s text-fg-warning">
              <TriangleAlert className="mt-0.5 size-4 shrink-0" />
              Jam yang diajukan melewati absen pulang ({displayClock(request.clock_out_at)}). Klik Sesuaikan Lembur untuk mengatur jam mulai dan
              jam selesai sebelum menyetujui.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <CostCard request={request} />
          <Card>
            <CardHeader>
              <CardTitle>Riwayat</CardTitle>
            </CardHeader>
            <CardContent>
              <ApprovalTimeline steps={request.timeline} />
            </CardContent>
          </Card>
        </div>
      </div>

      <AdjustOvertimeDialog request={dialog === "adjust" ? request : null} onClose={() => setDialog("none")} onApproved={reload} />
      <ApproveOvertimeDialog items={dialog === "approve" ? [request] : []} approvedCostBefore={null} onClose={() => setDialog("none")} onDone={reload} />
      <RejectOvertimeDialog items={dialog === "reject" ? [request] : []} onClose={() => setDialog("none")} onDone={reload} />
    </div>
  );
}

function SupervisorText({ request }: { request: OvertimeDetail }) {
  const supervisor = request.supervisor!;
  if (supervisor.decision === "approved" || supervisor.decision === "rejected") {
    return (
      <span className={supervisor.decision === "approved" ? "text-fg-success" : "text-fg-danger"}>
        {supervisor.decision === "approved" ? "Disetujui" : "Ditolak"} {supervisor.name}
        {supervisor.decided_at ? ` · ${formatDateTime(supervisor.decided_at)}` : ""}
      </span>
    );
  }
  return <span className="text-fg-warning">Menunggu {supervisor.name}</span>;
}

/** Kartu Perhitungan Biaya: versi jam diajukan; bila disetujui dengan jam disesuaikan, ditambah versi disetujui. */
function CostCard({ request }: { request: OvertimeDetail }) {
  const requested = request.calculation.requested;
  const approved = request.is_adjusted ? request.calculation.approved : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Perhitungan Biaya</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {!requested ? (
          <p className="typo-body-s text-fg-tertiary">Biaya hanya terlihat oleh pengguna dengan hak kelola upah.</p>
        ) : (
          <>
            <CostBlock
              calculation={requested}
              start={request.requested.start}
              totalLabel={`Biaya diajukan (${hoursLabel(request.requested.duration_minutes)}, dibulatkan)`}
              total={request.requested_cost}
            />
            {approved && request.approved && (
              <div className="border-t border-border pt-4">
                <CostBlock
                  calculation={approved}
                  start={request.approved.start}
                  totalLabel={`Biaya disetujui (${hoursLabel(request.approved.duration_minutes)}, dibulatkan)`}
                  total={request.approved_cost}
                />
              </div>
            )}
            <p className="typo-body-s text-fg-tertiary">
              Pengali mengikuti Pengaturan Lembur: jam ke-1 {requested.first_hour.multiplier.toLocaleString("id-ID")}×, jam berikutnya{" "}
              {requested.next_hours.multiplier.toLocaleString("id-ID")}×. Bila jam disesuaikan, biaya dihitung ulang di form Sesuaikan Lembur.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function CostBlock({ calculation, start, totalLabel, total }: { calculation: OvertimeCalculation; start: string; totalLabel: string; total: number | null }) {
  return (
    <div className="flex flex-col gap-2">
      <CalculationBreakdown calculation={calculation} start={start} />
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-2 typo-body-s">
        <span className="text-fg-primary">{totalLabel}</span>
        <span className="typo-label-l text-fg-link">{rupiahLabel(total ?? calculation.total)}</span>
      </div>
    </div>
  );
}
