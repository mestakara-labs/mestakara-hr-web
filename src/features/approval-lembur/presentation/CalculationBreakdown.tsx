import type { OvertimeCalculation } from "../domain/overtime-request";
import { displayClock, hoursLabel, rupiahLabel } from "../domain/overtime-request-rules";

/** "14:00" + 60 menit -> "15:00". */
function addMinutes(time: string, minutes: number): string {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** 1.5 -> "1,5" */
const multiplierText = (value: number) => value.toLocaleString("id-ID");

/**
 * RINCIAN PERHITUNGAN BIAYA LEMBUR dari server (angka & pengali dari Pengaturan Lembur, tidak dihitung di sini):
 *
 *   Tarif dasar (Rp2.375.000 ÷ 173)                 Rp13.728/jam
 *   Jam ke-1 (14.00–15.00) × 1,5                    Rp20.592
 *   Jam berikutnya (15.00–16.30, 1,5 jam) × 2       Rp41.184
 *
 * `start` (opsional) dipakai untuk menuliskan rentang jam setiap baris.
 */
export function CalculationBreakdown({ calculation, start }: { calculation: OvertimeCalculation; start?: string }) {
  const firstEnd = start ? addMinutes(start, Math.round(calculation.first_hour.hours * 60)) : null;
  const nextMinutes = Math.round(calculation.next_hours.hours * 60);
  const nextEnd = firstEnd ? addMinutes(firstEnd, nextMinutes) : null;

  return (
    <dl className="flex flex-col gap-2 typo-body-s">
      <Row
        label={`Tarif dasar (${rupiahLabel(calculation.base_salary)} ÷ ${calculation.hourly_divisor.toLocaleString("id-ID")})`}
        value={`${rupiahLabel(calculation.hourly_rate)}/jam`}
      />
      <Row
        label={`Jam ke-1${start && firstEnd ? ` (${displayClock(start)}–${displayClock(firstEnd)})` : ""} × ${multiplierText(calculation.first_hour.multiplier)}`}
        value={rupiahLabel(calculation.first_hour.amount)}
      />
      {nextMinutes > 0 && (
        <Row
          label={`Jam berikutnya (${firstEnd && nextEnd ? `${displayClock(firstEnd)}–${displayClock(nextEnd)}, ` : ""}${hoursLabel(nextMinutes)}) × ${multiplierText(calculation.next_hours.multiplier)}`}
          value={rupiahLabel(calculation.next_hours.amount)}
        />
      )}
    </dl>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-fg-secondary">{label}</dt>
      <dd className="shrink-0 text-fg-primary tabular-nums">{value}</dd>
    </div>
  );
}
