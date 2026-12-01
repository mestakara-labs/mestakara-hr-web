"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ExternalLink, FileText, X } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Avatar, AvatarFallback } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { ApprovalTimeline } from "@/components/shared/ApprovalTimeline";
import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { MapPreview } from "@/components/shared/map/MapPreview";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { formatRupiah } from "@/features/skema-upah";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { SelfServiceRequestDetail } from "../domain/self-service-request";
import { canVerify, requestStatusOption, requestTypeOption } from "../domain/self-service-request-rules";
import { pengajuanModule } from "../pengajuan.factory";
import { RejectDialog, VerifyDialog } from "./DecisionDialogs";
import { PENGAJUAN_URL } from "./VerifikasiPengajuanPage";

/**
 * Halaman DETAIL PENGAJUAN (desain v2 "Approval Izin/Cuti – Detail Cuti / Detail Dinas Luar"):
 *
 *   [←] Cuti Tahunan · Siti Rahmawati  [Menunggu Verifikasi]               [✕ Tolak] [✓ Verifikasi & Setujui]
 *   ┌ Pengaju ┐ (izin/cuti)                       ┌ Alur Persetujuan ┐
 *   ┌ Lokasi GPS + [Perbesar Peta] ┐ (dinas luar)
 *   ┌ Rincian Pengajuan / Keterangan Kegiatan + lampiran ┐
 *   ┌ Ketersediaan Tim pada Tanggal yang Sama ┐ (izin/cuti)
 *
 * Kartu "Akumulasi Izin & Cuti" dibuang (desain v2). Rekap Lembur hanya untuk pengajuan lembur lama.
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
              <Badge variant={status.tone}>{status.label}</Badge>
              {request.type === "field_duty" && (
                <Badge variant="warning" dot={false}>
                  {type.label}
                </Badge>
              )}
            </div>
            <p className="mt-1 typo-body-m text-fg-secondary">
              Diajukan dari aplikasi {formatDateTime(request.submitted_at)} · No. {request.number}
            </p>
          </div>
        </div>
        {canVerify(request.status) && (
          <div className="flex gap-2">
            <Button variant="outline" className="border-danger text-fg-danger" onClick={() => setDialog("reject")}>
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
          {request.field_duty_location && <FieldDutyMapCard detail={request} />}

          {request.type !== "field_duty" && (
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
                    (request.employee_detail.nik ?? request.employee.nik) && `NIK ${request.employee_detail.nik ?? request.employee.nik}`,
                    formatOptionalPositionTitle(request.employee.position_title, request.employee.position_description),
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
          )}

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
              </InfoPanel>
              {request.description && (
                <div className="rounded-xl bg-subtle px-4 py-3">
                  <p className="typo-body-s text-fg-tertiary">
                    {request.type === "field_duty" ? "Agenda" : request.type === "overtime" ? "Keterangan" : "Alasan"}
                  </p>
                  <p className="typo-body-m text-fg-primary">{request.description}</p>
                </div>
              )}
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
              <ApprovalTimeline steps={request.timeline} />
            </CardContent>
          </Card>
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

/** Peta titik GPS absen dinas luar + tombol Perbesar Peta (pop up "Peta Detail Dinas Luar"). */
function FieldDutyMapCard({ detail }: { detail: SelfServiceRequestDetail }) {
  const location = detail.field_duty_location!;
  const point = { latitude: location.latitude, longitude: location.longitude };
  const caption = `${location.address ?? "Alamat tidak tersedia"} · akurasi ${location.accuracy_m} m`;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lokasi GPS Saat Absen</CardTitle>
        <CardDescription>Tanpa pengecekan area. GPS tetap disimpan sebagai bukti.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <MapPreview
          className="h-64"
          pins={[{ id: "gps", ...point, tone: "info" }]}
          defaultCenter={point}
          ariaLabel="Peta lokasi absen dinas luar"
          expand={{
            title: `Lokasi Dinas Luar · ${detail.employee.name}`,
            description: caption,
            legend: [{ tone: "info", label: "Titik GPS saat absen (tanpa cek area)" }],
            facts: [
              { label: "Koordinat", value: `${location.latitude.toFixed(6)}, ${location.longitude.toFixed(6)}` },
              { label: "Akurasi", value: `${location.accuracy_m} m` },
              { label: "Alamat", value: location.address ?? "-" },
            ],
            googleMapsPoint: point,
          }}
        />
        <p className="typo-body-s text-fg-secondary">{caption}</p>
      </CardContent>
    </Card>
  );
}
