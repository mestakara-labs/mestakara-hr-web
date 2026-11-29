import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

/** Satu baris peringkat: nama, nilai utama (mis. biaya), keterangan kecil (mis. "18 jam · 39,9%"), dan panjang bilah. */
export interface RankingBarRow {
  key: string;
  name: string;
  value: ReactNode;
  note?: ReactNode;
  /** 0–100; bagian dari total */
  percent: number;
}

interface RankingBarCardProps {
  title: string;
  icon: LucideIcon;
  subtitle?: ReactNode;
  rows: RankingBarRow[];
  /** Kelas warna bilah, mis. "bg-success" */
  barClass: string;
  /** Tanpa nomor urut di kiri (mis. Biaya per Minggu yang urut tanggal) */
  numbered?: boolean;
  emptyMessage?: string;
  /** Catatan kecil di bawah daftar, mis. "2 objek lainnya: Rp24.000 (1 jam)." */
  footer?: ReactNode;
}

/**
 * KARTU PERINGKAT DENGAN BILAH (desain v2, Approval Lembur & Rekap Lembur):
 *
 *   (ikon) Per Subunit
 *          5 subunit
 *   1  Kebun Kertamanah                                   Rp452.000
 *      ▇▇▇▇▇▇▇▇▇▇▇▇▇▇░░░░░░░░░░░░░░                         18 jam · 39,9%
 *
 * Urutan baris mengikuti data yang dikirim (biasanya dari server, terbesar dulu).
 */
export function RankingBarCard({ title, icon: Icon, subtitle, rows, barClass, numbered = true, emptyMessage, footer }: RankingBarCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-subtle text-fg-secondary">
          <Icon className="size-4" />
        </span>
        <div>
          <CardTitle>{title}</CardTitle>
          {subtitle && <CardDescription>{subtitle}</CardDescription>}
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {rows.length === 0 && <p className="typo-body-s text-fg-tertiary">{emptyMessage ?? "Belum ada data pada periode ini."}</p>}
        {rows.map((row, index) => (
          <div key={row.key} className={cn("grid items-start gap-x-2", numbered ? "grid-cols-[1.25rem_1fr_auto]" : "grid-cols-[1fr_auto]")}>
            {numbered && <span className="typo-body-s text-fg-tertiary">{index + 1}</span>}
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="truncate typo-body-m text-fg-primary">{row.name}</span>
              <span className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full", barClass)} style={{ width: `${Math.min(100, Math.max(row.percent, 2))}%` }} />
              </span>
            </div>
            <div className="text-right">
              <p className="typo-label-m text-fg-link">{row.value}</p>
              {row.note && <p className="typo-body-s text-fg-tertiary">{row.note}</p>}
            </div>
          </div>
        ))}
        {footer && <p className="typo-body-s text-fg-tertiary">{footer}</p>}
      </CardContent>
    </Card>
  );
}

/** 39.94 -> "39,9%" */
export const percentLabel = (value: number | null | undefined) => `${(value ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
