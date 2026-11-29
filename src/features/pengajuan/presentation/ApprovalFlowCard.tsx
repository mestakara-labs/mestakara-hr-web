"use client";

import { ArrowRight, ChevronRight, CircleCheck, CircleX, ClipboardCheck, Hourglass, Send, Timer, type LucideIcon } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

import type { RequestStatus, SelfServiceRequestSummary } from "../domain/self-service-request";

interface ApprovalFlowCardProps {
  summary: SelfServiceRequestSummary;
  /** Mis. "1–22 Nov 2026" */
  periodLabel: string;
  /** Tahap yang sedang menyaring tabel; null = semua */
  active: RequestStatus | null;
  /** Klik tahap: saring tabel ke status itu (klik lagi / Diajukan = lepas saringan) */
  onSelect: (status: RequestStatus | null) => void;
}

interface Stage {
  status: RequestStatus | null;
  label: string;
  icon: LucideIcon;
  value: number;
  note: string;
  iconClass: string;
  noteClass?: string;
}

/**
 * KARTU ALUR APPROVAL (desain v2): 5 kotak sejajar, tinggi sama, tanpa tabel di dalamnya.
 *
 *   Alur Approval                                                        [⏱ Rata-rata proses 0,9 hari]
 *   [➤ Diajukan 62] › [⌛ Menunggu Atasan 4] › [📋 Menunggu Verifikasi 10 Tinjau →] › [✓ Disetujui 44] | [✕ Ditolak 4]
 *
 * Klik kotak = saring tabel di bawah. Teks kecil yang butuh Tambahan B (lewat N hari, atasan/admin) hilang bila belum dikirim.
 */
export function ApprovalFlowCard({ summary, periodLabel, active, onSelect }: ApprovalFlowCardProps) {
  const flow = summary.flow ?? {
    submitted: summary.pending_supervisor + summary.pending_hr + summary.approved_this_month + summary.rejected_this_month.total,
    pending_supervisor: summary.pending_supervisor,
    pending_hr: summary.pending_hr,
    approved: summary.approved_this_month,
    rejected: summary.rejected_this_month.total,
  };
  const overdue = flow.pending_supervisor_overdue ?? summary.pending_supervisor_overdue;
  const bySupervisor = flow.rejected_by_supervisor ?? summary.rejected_this_month.by_supervisor;
  const byHr = flow.rejected_by_hr ?? summary.rejected_this_month.by_hr;

  const stages: Stage[] = [
    { status: null, label: "Diajukan", icon: Send, value: flow.submitted, note: "dari aplikasi mobile", iconClass: "bg-info-subtle text-fg-info" },
    {
      status: "pending_supervisor",
      label: "Menunggu Atasan",
      icon: Hourglass,
      value: flow.pending_supervisor,
      note: overdue > 0 ? `${overdue} lewat batas pengingat` : "belum diputuskan atasan",
      iconClass: "bg-warning-subtle text-fg-warning",
      noteClass: overdue > 0 ? "text-fg-warning" : undefined,
    },
    { status: "pending_hr", label: "Menunggu Verifikasi", icon: ClipboardCheck, value: flow.pending_hr, note: "siap ditinjau", iconClass: "bg-info-subtle text-fg-info" },
    { status: "approved", label: "Disetujui", icon: CircleCheck, value: flow.approved, note: "kehadiran terisi", iconClass: "bg-success-subtle text-fg-success" },
    {
      status: "rejected",
      label: "Ditolak",
      icon: CircleX,
      value: flow.rejected,
      note: `${bySupervisor} atasan · ${byHr} admin`,
      iconClass: "bg-danger-subtle text-fg-danger",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Alur Approval</CardTitle>
        <CardDescription>Posisi pengajuan periode {periodLabel}. Klik tahap untuk menyaring tabel di bawah.</CardDescription>
        {flow.avg_process_days != null && (
          <CardAction>
            <Badge variant="neutral" dot={false}>
              <Timer />
              Rata-rata proses {flow.avg_process_days.toLocaleString("id-ID")} hari
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
          {stages.map((stage, index) => {
            const selected = stage.status === null ? active === null : active === stage.status;
            const Icon = stage.icon;
            return (
              <div key={stage.label} className="contents">
                {index > 0 && (
                  <span className="hidden items-center justify-center text-fg-tertiary md:flex" aria-hidden>
                    {stage.status === "rejected" ? <span className="h-12 w-px bg-border" /> : <ChevronRight className="size-4" />}
                  </span>
                )}
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(stage.status === null || selected ? null : stage.status)}
                  className={cn(
                    "flex h-full flex-col gap-3 rounded-xl border p-4 text-left transition-colors",
                    selected && stage.status !== null ? "border-info bg-info-subtle/60" : "border-border bg-surface hover:bg-subtle",
                  )}
                >
                  <span className="flex min-h-10 items-center gap-2 typo-label-m leading-tight text-fg-heading">
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", stage.iconClass)}>
                      <Icon className="size-4" />
                    </span>
                    {stage.label}
                  </span>
                  <span className="typo-display-m text-fg-heading tabular-nums">{(stage.value ?? 0).toLocaleString("id-ID")}</span>
                  <span className="mt-auto flex items-center justify-between gap-2 typo-body-s text-fg-tertiary">
                    <span className={stage.noteClass}>{stage.note}</span>
                    {stage.status === "pending_hr" && stage.value > 0 && (
                      <span className="flex items-center gap-1 text-fg-link">
                        Tinjau <ArrowRight className="size-3.5" />
                      </span>
                    )}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
