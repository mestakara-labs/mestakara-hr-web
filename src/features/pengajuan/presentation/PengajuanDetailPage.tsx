"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, CircleCheck, CircleX, ExternalLink, FileText, X } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Avatar, AvatarFallback } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { LocationMap } from "@/components/shared/map";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { formatRupiah } from "@/features/skema-upah";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { getInitials } from "@/lib/initials";

import type { SelfServiceRequestDetail, TimelineStep } from "../domain/self-service-request";
import { canVerify, requestStatusOption, requestTypeOption } from "../domain/self-service-request-rules";
import { pengajuanModule } from "../pengajuan.factory";
import { RejectDialog, VerifyDialog } from "./DecisionDialogs";
import { PENGAJUAN_URL } from "./VerifikasiPengajuanPage";

/**
 * Halaman DETAIL PENGAJUAN (desain figcraft "Verifikasi Pengajuan – Detail Cuti / Dinas Luar / Lembur"):
 *
 *   [←] Cuti Tahunan · Siti Rahmawati  [Menunggu Verifikasi SDM]          [Tolak] [Verifikasi & Setujui]
 *   ┌ Pengaju ┐                                  ┌ Alur Persetujuan ┐
 *   ┌ Rincian Pengajuan + lampiran ┐             ┌ Akumulasi Izin & Cuti Tahun Ini / Rekap Lembur ┐
 *   ┌ Ketersediaan Tim / Lokasi GPS ┐
 */
export function PengajuanDetailPage({ id }: { id: string }) {
  const { data: request, loading, error, reload } = useLoad(() => pengajuanModule.repository.get(id), [id]);
  const [dialog, setDialog] = useState<"none" | "verify" | "reject">("none");

  if (loading) return <PageLoading label="Memuat pengajuan..." />;
  if (error || !request) return <PageError message={error ?? "Pengajuan tidak ditemukan."} />;

  const type = requestTypeOption(request.type);
  const status = requestStatusOption(request.status);

  return (
    <div className="flex w-full flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button variant="outline" size="icon" asChild className="shrink-0 rounded-full">
            <Link href={PENGAJUAN_URL} aria-label="Kembali">
              <ChevronLeft />
            </Link>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="typo-h3 text-fg-heading">
                {request.summary.split(" · ")[0]} · {request.employee.name}
              </h1>
              <Badge variant={type.tone} dot={false}>
                {type.label}
              </Badge>
              <Badge variant={status.tone}>{status.label}</Badge>
            </div>
            <p className="mt-1 typo-body-m text-fg-secondary">
              Diajukan dari aplikasi {formatDateTime(request.submitted_at)} · No. {request.number}
            </p>
          </div>
        </div>
        {canVerify(request.status) && (
          <div className="flex gap-2">
            <Button variant="outline" className="text-fg-danger" onClick={() => setDialog("reject")}>
              <X />
              Tolak
            </Button>
            <Button onClick={() => setDialog("verify")}>
              <Check />
              Verifikasi & Setujui
            </Button>
          </div>
        )}
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Pengaju</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-3">
              <Avatar size="lg">
                <AvatarFallback>{getInitials(request.employee.name)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="typo-h3 text-fg-heading">{request.employee.name}</p>
                <p className="typo-body-s text-fg-secondary">
                  {[
                    request.employee_detail.nik && `NIK ${request.employee_detail.nik}`,
                    request.employee.position_title,
                    request.employee.work_group_name,
                    request.employee_detail.sub_unit_name,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <Badge variant="info" dot={false}>
                {request.employee_detail.employment_status}
              </Badge>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{request.type === "field_duty" ? "Keterangan Kegiatan" : request.type === "overtime" ? "Rincian Lembur" : "Rincian Pengajuan"}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <InfoPanel>
                {request.details.map((row) => (
                  <InfoRow key={row.label} label={row.label}>
                    {row.value}
                  </InfoRow>
                ))}
                {request.description && (
                  <InfoRow label={request.type === "field_duty" ? "Agenda" : request.type === "overtime" ? "Keterangan" : "Alasan"}>
                    {request.description}
                  </InfoRow>
                )}
              </InfoPanel>
              {request.attachments.length > 0 && (
                <div className="flex flex-col gap-2">
                  <p className="typo-label-m text-fg-secondary">Lampiran</p>
                  {request.attachments.map((file) => (
                    <a
                      key={file.url}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex max-w-md items-center gap-3 rounded-xl border border-border p-3 hover:bg-subtle"
                    >
                      <span className="flex size-9 items-center justify-center rounded-lg bg-danger-subtle text-fg-danger">
                        <FileText className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate typo-label-m text-fg-heading">{file.name}</span>
                        <span className="block typo-body-s text-fg-tertiary">{file.size}</span>
                      </span>
                      <ExternalLink className="size-4 text-fg-tertiary" />
                    </a>
                  ))}
                </div>
              )}
              {request.checks.map((check) => (
                <Alert key={check.message} variant={check.ok ? "success" : "warning"}>
                  <AlertDescription>{check.message}</AlertDescription>
                </Alert>
              ))}
            </CardContent>
          </Card>

          {request.field_duty_location && (
            <Card>
              <CardHeader>
                <CardTitle>Lokasi GPS saat Absen</CardTitle>
                <CardDescription>Tanpa pengecekan area. GPS tetap disimpan sebagai bukti.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <LocationMap
                  className="h-64"
                  pins={[{ id: "gps", latitude: request.field_duty_location.latitude, longitude: request.field_duty_location.longitude, tone: "info" }]}
                />
                <p className="typo-body-s text-fg-secondary">
                  {request.field_duty_location.address ?? "-"} · akurasi {request.field_duty_location.accuracy_m} m
                </p>
              </CardContent>
            </Card>
          )}

          {request.team_availability && (
            <Card>
              <CardHeader>
                <CardTitle>Ketersediaan Tim pada Tanggal yang Sama</CardTitle>
                <CardDescription>{request.employee.work_group_name ?? "Regu"}</CardDescription>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table className="min-w-140">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Masuk</TableHead>
                      <TableHead>Cuti / Izin / Libur</TableHead>
                      <TableHead>Kekuatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {request.team_availability.map((day) => (
                      <TableRow key={day.date}>
                        <TableCell className="whitespace-nowrap">{formatDate(day.date)}</TableCell>
                        <TableCell>{day.present}</TableCell>
                        <TableCell>{day.absent_names.join(", ") || "-"}</TableCell>
                        <TableCell>
                          <Badge variant={day.tone}>
                            {day.present}/{day.total}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Alur Persetujuan</CardTitle>
            </CardHeader>
            <CardContent>
              <Timeline steps={request.timeline} />
            </CardContent>
          </Card>
          {request.leave_accumulation && <LeaveAccumulationCard detail={request} />}
          {request.overtime_recap && (
            <Card>
              <CardHeader>
                <CardTitle>Rekap Lembur {request.overtime_recap.month_label}</CardTitle>
                <CardDescription>{request.employee.name}</CardDescription>
              </CardHeader>
              <CardContent>
                <InfoPanel>
                  <InfoRow label="Total jam">{request.overtime_recap.total_hours} jam</InfoRow>
                  <InfoRow label="Jumlah kali">{request.overtime_recap.count} kali</InfoRow>
                  <InfoRow label="Jam minggu ini">{request.overtime_recap.week_hours} jam</InfoRow>
                  {request.overtime_recap.estimated_pay !== null && (
                    <InfoRow label="Perkiraan upah lembur">{formatRupiah(request.overtime_recap.estimated_pay)}</InfoRow>
                  )}
                </InfoPanel>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {dialog === "verify" && (
        <VerifyDialog
          request={request}
          onClose={() => setDialog("none")}
          onDone={() => {
            setDialog("none");
            reload();
          }}
        />
      )}
      {dialog === "reject" && (
        <RejectDialog
          request={request}
          onClose={() => setDialog("none")}
          onDone={() => {
            setDialog("none");
            reload();
          }}
        />
      )}
    </div>
  );
}

/** Akumulasi izin & cuti tahun ini (Casual tidak punya saldo cuti, jadi tanpa "sisa"). */
function LeaveAccumulationCard({ detail }: { detail: SelfServiceRequestDetail }) {
  const accumulation = detail.leave_accumulation!;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Akumulasi Izin & Cuti Tahun Ini</CardTitle>
        <CardDescription>{accumulation.year} · termasuk pengajuan ini (+{accumulation.this_request_days} hari)</CardDescription>
      </CardHeader>
      <CardContent>
        <InfoPanel>
          {accumulation.items.length === 0 ? (
            <InfoRow label="Belum ada">-</InfoRow>
          ) : (
            accumulation.items.map((item) => (
              <InfoRow key={item.name} label={item.name}>
                {item.days} hari{item.hours ? ` · ${item.hours} jam` : ""}
              </InfoRow>
            ))
          )}
        </InfoPanel>
        <p className="mt-2 typo-body-s text-fg-tertiary">
          Karyawan Casual tidak punya saldo cuti; angka ini hanya akumulasi karena upah dibayar per hari kerja.
        </p>
      </CardContent>
    </Card>
  );
}

/** Garis waktu alur persetujuan: ✓ selesai, ⏱ menunggu, ○ belum, ✕ ditolak. */
function Timeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((step, index) => {
        const last = index === steps.length - 1;
        return (
          <li key={`${step.step}-${index}`} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  step.state === "done" && "bg-brand text-fg-on-brand",
                  step.state === "now" && "bg-orange-500 text-white",
                  step.state === "rejected" && "bg-danger text-white",
                  step.state === "todo" && "bg-muted text-fg-tertiary",
                )}
                aria-hidden
              >
                {step.state === "done" ? <CircleCheck className="size-3.5" /> : step.state === "rejected" ? <CircleX className="size-3.5" /> : <span className="size-1.5 rounded-full bg-current" />}
              </span>
              {!last && <span className={cn("w-0.5 flex-1", step.state === "done" ? "bg-brand" : "bg-border")} />}
            </div>
            <div className={cn("min-w-0 pb-4", last && "pb-0")}>
              <p className="typo-label-m text-fg-heading">{step.step}</p>
              <p className="typo-body-s text-fg-secondary">
                {[step.actor_name, step.at && formatDateTime(step.at)].filter(Boolean).join(" · ") || (step.state === "now" ? "Menunggu Anda" : "")}
              </p>
              {step.note && <p className="typo-body-s text-fg-tertiary">“{step.note}”</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
