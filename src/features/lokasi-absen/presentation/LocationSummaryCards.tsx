import { CircleCheck, MapPin, TriangleAlert, UsersRound } from "lucide-react";

import type { StatTone } from "@/components/shared/ProportionBar";
import { SummaryCard, SummaryCardGrid, type SummaryDetail } from "@/components/shared/SummaryCard";
import { formatShare } from "@/lib/dashboard-format";

import type { AttendanceLocationSummary } from "../domain/attendance-location";

/** Berapa subunit yang dirinci di kartu Lokasi Aktif. */
const MAX_SUB_UNIT_ROWS = 4;

/** Nilai kartu selama backend belum mengirim angka desain v2. */
const NOT_AVAILABLE = "-";

/** Angka ribuan; null/undefined (belum ada data dari server) -> "-". */
const count = (value: number | null | undefined) => (value == null ? "-" : value.toLocaleString("id-ID"));
const decimal = (value: number | null | undefined) => (value == null ? "-" : value.toLocaleString("id-ID", { maximumFractionDigits: 1 }));

/**
 * EMPAT KARTU RINGKASAN di atas peta & tabel Lokasi Absen (desain v2):
 *
 *   [Lokasi Aktif 14 lokasi] [Regu Terhubung 85%] [Absen di Dalam Area 97,6%] [Lokasi Perlu Ditinjau 3 lokasi]
 *
 * Angka dihitung server (GET /attendance-locations/summary). Angka desain v2 yang belum dikirim tampil "-".
 */
export function LocationSummaryCards({ summary }: { summary: AttendanceLocationSummary }) {
  const total = summary.active + summary.inactive;
  const { work_groups: groups, area, needs_review: review, review_thresholds: thresholds } = summary;

  const subUnitDetails: SummaryDetail[] = (summary.by_sub_unit ?? [])
    .slice(0, MAX_SUB_UNIT_ROWS)
    .map((item) => ({ label: item.name, value: count(item.active) }));

  // Pembagi = absen yang benar-benar dicek area (absen oleh atasan / dinas luar / tanpa GPS tidak dihitung).
  const checkedTotal = area ? area.inside + area.outside : summary.mobile_events_this_month;

  return (
    <SummaryCardGrid>
      <SummaryCard
        title="Lokasi Aktif"
        icon={MapPin}
        value={count(summary.active)}
        unit="lokasi"
        note={`dari ${count(total)} lokasi terdaftar · ${count(summary.inactive)} nonaktif`}
        bar={{ segments: [{ value: summary.active, tone: "success" }], total }}
        details={subUnitDetails}
      />

      <SummaryCard
        title="Regu Terhubung"
        icon={UsersRound}
        tone="info"
        value={formatShare(summary.work_groups_with_location, summary.work_groups_total)}
        note={`${count(summary.work_groups_with_location)} dari ${count(summary.work_groups_total)} regu punya lokasi absen`}
        bar={{ segments: [{ value: summary.work_groups_with_location, tone: "info" }], total: summary.work_groups_total }}
        details={
          groups
            ? [
                {
                  label: "Regu Belum Punya Lokasi",
                  value: count(groups.without_location),
                  emphasis: groups.without_location > 0 ? "warning" : undefined,
                },
                { label: "Karyawan Tercakup", value: `${count(groups.employees_covered)} orang` },
                { label: "Karyawan Tanpa Lokasi", value: `${count(groups.employees_uncovered)} orang` },
                { label: "Rata-rata Lokasi per Regu", value: decimal(groups.avg_locations_per_group) },
              ]
            : undefined
        }
      />

      <SummaryCard
        title="Absen di Dalam Area"
        icon={CircleCheck}
        tone="success"
        value={checkedTotal === 0 ? NOT_AVAILABLE : area ? `${decimal(area.inside_rate)}%` : `${decimal(100 - summary.outside_area.rate)}%`}
        note={
          area
            ? `${count(area.inside)} dari ${count(checkedTotal)} absen mobile yang dicek area bulan ini`
            : `${count(summary.mobile_events_this_month - summary.outside_area.count)} dari ${count(summary.mobile_events_this_month)} absen mobile bulan ini`
        }
        bar={{
          segments: [
            { value: area?.inside ?? summary.mobile_events_this_month - summary.outside_area.count, tone: "success" },
            { value: area?.outside ?? summary.outside_area.count, tone: "danger" },
          ],
        }}
        details={[
          {
            label: "Di Dalam Area",
            value: count(area?.inside ?? summary.mobile_events_this_month - summary.outside_area.count),
            dot: "success" as StatTone,
          },
          { label: "Di Luar Area", value: count(area?.outside ?? summary.outside_area.count), dot: "danger" as StatTone },
          ...(area
            ? [
                { label: "Rata-rata Akurasi GPS", value: area.avg_accuracy_m == null ? "-" : `${count(area.avg_accuracy_m)} m` },
                { label: "Rata-rata Jarak ke Titik", value: area.avg_distance_m == null ? "-" : `${count(area.avg_distance_m)} m` },
              ]
            : []),
        ]}
      />

      <SummaryCard
        title="Lokasi Perlu Ditinjau"
        icon={TriangleAlert}
        tone="warning"
        value={review ? count(review.total) : NOT_AVAILABLE}
        unit={review ? "lokasi" : undefined}
        note={review ? "perlu dicek radius atau pemakaiannya" : "belum tersedia dari server"}
        bar={review ? { segments: [{ value: review.total, tone: "warning" }], total: Math.max(summary.active, review.total) } : undefined}
        details={
          review
            ? [
                { label: `Di Luar Area di Atas ${decimal(thresholds?.outside_rate ?? 2)}%`, value: count(review.outside_over_threshold) },
                { label: `Tidak Dipakai ${thresholds?.unused_days ?? 30} Hari`, value: count(review.unused_30_days) },
                { label: "Belum Punya Regu", value: count(review.without_group) },
                { label: "Akurasi GPS Rendah", value: count(review.low_accuracy) },
              ]
            : undefined
        }
      />
    </SummaryCardGrid>
  );
}
