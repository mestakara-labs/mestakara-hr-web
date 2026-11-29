import { CalendarCheck, Clock, Flag, UserX } from "lucide-react";

import { SummaryCard, SummaryCardGrid } from "@/components/shared/SummaryCard";

import type { AttendanceRecordSummary } from "../domain/attendance-record";

const count = (value: number | null | undefined) => (value == null ? "-" : value.toLocaleString("id-ID"));
const percent = (value: number | null | undefined) => (value == null ? "-" : `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`);

/**
 * EMPAT KARTU RINGKASAN Rekap Daftar Hadir (desain v2):
 *
 *   [Kehadiran 94,2%] [Ketepatan Waktu 91,4%] [Tidak Hadir 296 hari] [Perlu Ditinjau 38 absen]
 *
 * Semua angka untuk filter periode/subunit/regu yang sedang dipilih (GET /attendance-records/summary).
 */
export function RecordSummaryCards({ summary }: { summary: AttendanceRecordSummary }) {
  const { attendance, punctuality, absence, needs_review: review } = summary;

  return (
    <SummaryCardGrid>
      <SummaryCard
        title="Kehadiran"
        icon={CalendarCheck}
        value={attendance.scheduled_days ? percent(attendance.rate) : "-"}
        note={`${count(attendance.present_days)} dari ${count(attendance.scheduled_days)} hari kerja terjadwal`}
        bar={{ segments: [{ value: attendance.present_days, tone: "success" }], total: attendance.scheduled_days }}
        details={[
          { label: "Absen dari Aplikasi", value: count(attendance.from_app) },
          { label: "Koreksi Manual", value: count(attendance.manual) },
          { label: "Dinas Luar", value: count(attendance.field_duty) },
          { label: "Rata-rata per Hari", value: `${count(attendance.avg_present_per_day)} orang` },
        ]}
      />
      <SummaryCard
        title="Ketepatan Waktu"
        icon={Clock}
        tone="info"
        value={punctuality.on_time + punctuality.late ? percent(punctuality.rate) : "-"}
        note={`tepat waktu dari ${count(punctuality.on_time + punctuality.late)} kehadiran`}
        bar={{ segments: [{ value: punctuality.on_time, tone: "info" }], total: punctuality.on_time + punctuality.late }}
        details={[
          { label: "Terlambat", value: `${count(punctuality.late)} kali` },
          { label: "Rata-rata Keterlambatan", value: `${count(punctuality.avg_late_minutes)} menit` },
          { label: "Pulang Cepat", value: `${count(punctuality.early_leave)} kali` },
          { label: "Tidak Absen Pulang", value: `${count(punctuality.no_clock_out)} kali` },
        ]}
      />
      <SummaryCard
        title="Tidak Hadir"
        icon={UserX}
        tone="warning"
        value={count(absence.days)}
        unit="hari"
        note={`${percent(absence.rate)} dari hari kerja terjadwal`}
        bar={{
          segments: [
            { value: absence.permit, tone: "info", label: "Izin" },
            { value: absence.sick, tone: "warning", label: "Sakit" },
            { value: absence.leave, tone: "accent", label: "Cuti" },
            { value: absence.without_notice, tone: "danger", label: "Tanpa Keterangan" },
          ],
        }}
        details={[
          { label: "Izin", value: count(absence.permit), dot: "info" },
          { label: "Sakit", value: count(absence.sick), dot: "warning" },
          { label: "Cuti", value: count(absence.leave), dot: "accent" },
          { label: "Tanpa Keterangan", value: count(absence.without_notice), dot: "danger" },
        ]}
      />
      <SummaryCard
        title="Perlu Ditinjau"
        icon={Flag}
        tone="danger"
        value={count(review.unreviewed)}
        unit="absen"
        note={`belum ditinjau dari ${count(review.flagged_total)} absen bertanda`}
        bar={{ segments: [{ value: review.unreviewed, tone: "warning" }], total: Math.max(review.flagged_total, review.unreviewed) }}
        details={[
          { label: "Di Luar Area", value: count(review.outside_area) },
          { label: "Offline", value: count(review.offline) },
          { label: "Ditolak: Periode Dikunci", value: count(review.rejected_period_locked) },
          { label: "Menunggu Atasan", value: count(review.awaiting_supervisor) },
        ]}
      />
    </SummaryCardGrid>
  );
}
