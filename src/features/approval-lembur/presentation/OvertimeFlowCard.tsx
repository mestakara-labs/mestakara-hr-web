"use client";

import { ChevronRight, CircleCheck, CircleX, ClipboardCheck, Hourglass, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

import type { OvertimeStatus, OvertimeSummary } from "../domain/overtime-request";
import { hoursLabel, rupiahLabel, signedHoursLabel } from "../domain/overtime-request-rules";

interface OvertimeFlowCardProps {
  summary: OvertimeSummary;
  /** Tahap yang sedang menyaring tabel; null = semua */
  active: OvertimeStatus | null;
  onSelect: (status: OvertimeStatus | null) => void;
}

const STAGES: { status: OvertimeStatus; label: string; icon: LucideIcon; iconClass: string; estimate: boolean }[] = [
  { status: "pending_supervisor", label: "Menunggu Atasan", icon: Hourglass, iconClass: "bg-warning-subtle text-fg-warning", estimate: true },
  { status: "pending_hr", label: "Menunggu Verifikasi", icon: ClipboardCheck, iconClass: "bg-info-subtle text-fg-info", estimate: true },
  { status: "approved", label: "Disetujui", icon: CircleCheck, iconClass: "bg-success-subtle text-fg-success", estimate: false },
  { status: "rejected", label: "Ditolak", icon: CircleX, iconClass: "bg-danger-subtle text-fg-danger", estimate: false },
];

/**
 * KARTU LEMBUR DAN BIAYA (desain v2): 4 tahap sejajar, klik tahap = saring tabel (klik lagi = lepas).
 *
 *   Lembur dan Biaya                                    [↘ Disesuaikan admin: −7 jam · hemat Rp96.400]
 *   [⌛ Menunggu Atasan 3 · 9 jam · est. Rp230.000] › [📋 Menunggu Verifikasi 2] › [✓ Disetujui 17] | [✕ Ditolak 1]
 */
export function OvertimeFlowCard({ summary, active, onSelect }: OvertimeFlowCardProps) {
  const adjusted = summary.adjusted;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lembur dan Biaya</CardTitle>
        <CardDescription>Jam dan estimasi biaya per tahap. Klik tahap untuk menyaring tabel di bawah.</CardDescription>
        {adjusted && adjusted.count > 0 && (
          <CardAction>
            <Badge variant={adjusted.minutes_diff <= 0 ? "success" : "warning"} dot={false}>
              {adjusted.minutes_diff <= 0 ? <TrendingDown /> : <TrendingUp />}
              Disesuaikan admin: {signedHoursLabel(adjusted.minutes_diff)}
              {adjusted.cost_diff != null && adjusted.cost_diff !== 0
                ? ` · ${adjusted.cost_diff < 0 ? "hemat" : "tambah"} ${rupiahLabel(Math.abs(adjusted.cost_diff))}`
                : ""}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
          {STAGES.map((stage, index) => {
            const data = summary.by_status?.[stage.status] ?? { count: 0, minutes: 0, estimated_cost: null };
            const selected = active === stage.status;
            const Icon = stage.icon;
            const costText = data.estimated_cost != null && stage.status !== "rejected" ? `${stage.estimate ? "est. " : ""}${rupiahLabel(data.estimated_cost)}` : null;
            return (
              <div key={stage.status} className="contents">
                {index > 0 && (
                  <span className="hidden items-center justify-center text-fg-tertiary md:flex" aria-hidden>
                    {stage.status === "rejected" ? <span className="h-12 w-px bg-border" /> : <ChevronRight className="size-4" />}
                  </span>
                )}
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(selected ? null : stage.status)}
                  className={cn(
                    "flex h-full flex-col gap-3 rounded-xl border p-4 text-left transition-colors",
                    selected ? "border-info bg-info-subtle/60" : "border-border bg-surface hover:bg-subtle",
                  )}
                >
                  <span className="flex items-center gap-2 typo-label-m text-fg-heading">
                    <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full", stage.iconClass)}>
                      <Icon className="size-4" />
                    </span>
                    {stage.label}
                  </span>
                  <span className="flex items-baseline gap-1.5">
                    <span className="typo-display-m text-fg-heading tabular-nums">{data.count.toLocaleString("id-ID")}</span>
                    <span className="typo-body-s text-fg-secondary">pengajuan</span>
                  </span>
                  <span className="mt-auto typo-body-s text-fg-tertiary">{[hoursLabel(data.minutes), costText].filter(Boolean).join(" · ")}</span>
                </button>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
