import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

import { ProportionBar, TONE_FILL, type ProportionSegment, type StatTone } from "./ProportionBar";

/** Warna lingkaran ikon di pojok kartu. */
const ICON_TONE: Record<StatTone, string> = {
  success: "bg-success-subtle text-fg-success",
  info: "bg-info-subtle text-fg-info",
  warning: "bg-warning-subtle text-fg-warning",
  danger: "bg-danger-subtle text-fg-danger",
  neutral: "bg-subtle text-fg-secondary",
  accent: "bg-accent-subtle text-fg-accent",
};

/** Satu baris rincian di bawah bilah, mis. { label: "Terlambat", value: "412 kali" }. */
export interface SummaryDetail {
  label: string;
  value: ReactNode;
  /** Titik warna di depan label (dipakai bila bilahnya bertumpuk, supaya warnanya bisa dicocokkan) */
  dot?: StatTone;
  /** Nilai diberi warna peringatan, mis. angka yang perlu ditindaklanjuti */
  emphasis?: "danger" | "warning";
}

interface SummaryCardProps {
  title: string;
  icon: LucideIcon;
  /** Warna ikon; bawaan hijau */
  tone?: StatTone;
  /** Nilai besar, mis. "94,2%" atau 296 */
  value: ReactNode;
  /** Satuan kecil di samping nilai, mis. "hari", "lokasi" */
  unit?: string;
  /** Keterangan di bawah nilai, mis. "4.812 dari 5.108 hari kerja terjadwal" */
  note?: ReactNode;
  /** Bilah proporsi (opsional) */
  bar?: { segments: ProportionSegment[]; total?: number };
  /** 3–4 baris rincian (opsional) */
  details?: SummaryDetail[];
}

/**
 * KARTU RINGKASAN (KPI) desain v2:
 *
 *   ┌ Kehadiran                    (ikon) ┐
 *   │ 94,2%                               │  nilai + satuan
 *   │ 4.812 dari 5.108 hari kerja         │  keterangan
 *   │ ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇░░          │  bilah proporsi
 *   │ ─────────────────────────────────── │
 *   │ Absen dari Aplikasi          4.701  │  rincian
 *   │ Koreksi Manual                 111  │
 *   └─────────────────────────────────────┘
 *
 * Susun beberapa kartu dengan SummaryCardGrid. Kartu angka sederhana yang lama tetap NumberCard.
 */
export function SummaryCard({ title, icon: Icon, tone = "success", value, unit, note, bar, details }: SummaryCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardAction>
          <span className={cn("flex size-10 items-center justify-center rounded-full", ICON_TONE[tone])}>
            <Icon className="size-5" />
          </span>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="flex items-baseline gap-1.5">
            <span className="typo-display-m text-fg-heading tabular-nums">{value}</span>
            {unit && <span className="typo-body-m text-fg-secondary">{unit}</span>}
          </p>
          {note && <p className="typo-body-s text-fg-secondary">{note}</p>}
        </div>

        {bar && <ProportionBar segments={bar.segments} total={bar.total} />}

        {details && details.length > 0 && (
          <dl className="flex flex-col gap-1.5 border-t border-border pt-3">
            {details.map((detail) => (
              <div key={detail.label} className="flex items-center justify-between gap-3 typo-body-s">
                <dt className="flex min-w-0 items-center gap-2 text-fg-secondary">
                  {detail.dot && <span className={cn("size-2 shrink-0 rounded-full", TONE_FILL[detail.dot])} />}
                  <span className="truncate">{detail.label}</span>
                </dt>
                <dd
                  className={cn(
                    "shrink-0 typo-label-m tabular-nums",
                    detail.emphasis === "danger" && "text-fg-danger",
                    detail.emphasis === "warning" && "text-fg-warning",
                    !detail.emphasis && "text-fg-heading",
                  )}
                >
                  {detail.value}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

/** Deretan kartu ringkasan: 1 kolom di HP, 2 di tablet, 4 di layar lebar. */
export function SummaryCardGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}
