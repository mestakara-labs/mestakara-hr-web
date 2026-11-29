import { cn } from "cn";

/** Warna yang dipakai bilah proporsi & titik warna di kartu ringkasan. */
export type StatTone = "success" | "info" | "warning" | "danger" | "neutral" | "accent";

/** Kelas latar per warna (bilah & titik). */
export const TONE_FILL: Record<StatTone, string> = {
  success: "bg-success",
  info: "bg-info",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-border-strong",
  accent: "bg-chart-3",
};

/** Satu bagian bilah, mis. { value: 112, tone: "info", label: "Izin" }. */
export interface ProportionSegment {
  value: number;
  tone: StatTone;
  /** Untuk pembaca layar */
  label?: string;
}

interface ProportionBarProps {
  /**
   * Bagian-bagian bilah. Satu bagian + `total` = bilah persen biasa (mis. 94,2% hijau);
   * beberapa bagian tanpa `total` = bilah bertumpuk yang dibandingkan dengan jumlah semua bagian.
   */
  segments: ProportionSegment[];
  /** Pembanding 100%. Kosong = jumlah semua bagian. */
  total?: number;
  className?: string;
}

/**
 * BILAH PROPORSI di kartu ringkasan:
 *
 *   ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇░░      satu bagian: 94,2% dari total
 *   ▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇▇      bertumpuk: Izin | Sakit | Cuti | Tanpa Keterangan
 *
 * Sisa yang belum terisi tampil abu-abu.
 */
export function ProportionBar({ segments, total, className }: ProportionBarProps) {
  const sum = segments.reduce((result, segment) => result + Math.max(segment.value, 0), 0);
  const base = total ?? sum;

  return (
    <div
      className={cn("flex h-2 w-full overflow-hidden rounded-full bg-subtle", className)}
      role="img"
      aria-label={segments.map((segment) => `${segment.label ?? ""} ${segment.value}`.trim()).join(", ")}
    >
      {base > 0 &&
        segments.map((segment, index) => (
          <span
            key={`${segment.tone}-${index}`}
            className={cn("h-full", TONE_FILL[segment.tone])}
            style={{ width: `${(Math.max(segment.value, 0) / base) * 100}%` }}
          />
        ))}
    </div>
  );
}
