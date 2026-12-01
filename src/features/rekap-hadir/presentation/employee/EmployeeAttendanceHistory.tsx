"use client";

import { useState, type ReactNode } from "react";

import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";
import { currentMonthRange, type DateRange } from "@/lib/date-range-rules";
import { currentPeriod, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import type { AttendanceCalendar } from "../../domain/employee-attendance";
import { rekapHadirModule } from "../../rekap-hadir.factory";
import { AttendanceDayDialog, type AttendanceDayTarget } from "../AttendanceDayDialog";
import { manualCorrectionHref } from "../manual/manual-links";
import { AttendanceCalendarCard } from "./AttendanceCalendarCard";
import { EmployeeRecordsCard } from "./EmployeeRecordsCard";

interface EmployeeAttendanceHistoryProps {
  employeeId: string;
  /** Rentang awal Daftar Kehadiran (mis. dari Rekap Daftar Hadir); bawaan bulan berjalan */
  initialRange?: DateRange;
  /** Isi di atas kalender setelah identitas karyawan termuat (kartu karyawan di Detail Absensi Karyawan) */
  header?: (employee: AttendanceCalendar["employee"]) => ReactNode;
  /** Alamat halaman ini, untuk kembali dari form Koreksi Manual */
  backHref?: string;
  /** Tombol tambahan di kepala kartu Daftar Kehadiran (mis. "Lihat di Rekap Daftar Hadir" di tab Histori Absensi) */
  recordsAction?: ReactNode;
}

/**
 * RIWAYAT ABSENSI SATU KARYAWAN: Kalender Kehadiran + Daftar Kehadiran + pop up Detail Absen.
 * Dipakai halaman Detail Absensi Karyawan dan (nanti) tab Histori Absensi di detail Data Karyawan.
 *
 *   [header(employee)]
 *   [Kalender Kehadiran]   klik tanggal ─┐
 *   [Daftar Kehadiran]     Lihat Rincian ┴─► AttendanceDayDialog (+ Koreksi Manual bila boleh)
 */
export function EmployeeAttendanceHistory({ employeeId, initialRange, header, backHref, recordsAction }: EmployeeAttendanceHistoryProps) {
  const { can } = useAuth();
  const [period, setPeriod] = useState<DataPeriod>(() => currentPeriod());
  const [range, setRange] = useState<DateRange>(() => initialRange ?? currentMonthRange());
  const [target, setTarget] = useState<AttendanceDayTarget | null>(null);

  const calendar = useLoad(() => rekapHadirModule.employeeRepository.calendar(employeeId, toPeriodParam(period)), [employeeId, period.year, period.month]);
  const employee = calendar.data?.employee ?? null;
  const identity = employee ?? { id: employeeId, name: "", position_title: null, position_description: null, work_group_name: null };

  return (
    <div className="flex flex-col gap-5">
      {employee && header?.(employee)}

      <AttendanceCalendarCard
        period={period}
        onPeriodChange={setPeriod}
        calendar={calendar.data}
        loading={calendar.loading || calendar.refreshing}
        error={calendar.error}
        onOpenDay={(day) => setTarget({ employee: identity, date: day.date, code: day.code })}
      />

      {/* Karyawan tanpa fitur absen (mis. Tetap): kalender sudah menjelaskan; daftar kehadiran tidak ditampilkan. */}
      {calendar.data?.has_attendance_feature !== false && (
        <EmployeeRecordsCard
          employeeId={employeeId}
          range={range}
          onRangeChange={setRange}
          onOpenRow={(row) => setTarget({ employee: identity, date: row.date, record: row })}
          action={recordsAction}
        />
      )}

      <AttendanceDayDialog
        target={target}
        correctionHref={can(ABILITY.manualAttendanceManage) ? (id, date) => manualCorrectionHref(id, date, backHref) : undefined}
        onClose={() => setTarget(null)}
      />
    </div>
  );
}
