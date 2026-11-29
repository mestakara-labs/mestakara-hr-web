"use client";

import { useState, type ReactNode } from "react";

import { useLoad } from "@/hooks/useLoad";

import type { PayrollHistoryEmployee } from "../../domain/payroll-history";
import { daftarUpahModule } from "../../daftar-upah.factory";
import { currentMonth, shiftMonth } from "./payroll-format";
import { PayrollPeriodDialog } from "./PayrollPeriodDialog";
import { PayrollPeriodsCard, type MonthRange } from "./PayrollPeriodsCard";
import { PayrollTrendCard } from "./PayrollTrendCard";

/** Bawaan: 6 bulan terakhir + bulan berjalan (mis. Mei–Nov). */
function defaultRange(): MonthRange {
  const to = currentMonth();
  return { from: shiftMonth(to, -6), to };
}

interface PayrollHistorySectionsProps {
  employeeId: string;
  /** Isi di atas tren setelah identitas termuat (kartu karyawan di Detail Upah Karyawan) */
  header?: (employee: PayrollHistoryEmployee) => ReactNode;
}

/**
 * RIWAYAT UPAH SATU KARYAWAN: Tren Upah Diterima + Daftar Upah per Periode + pop up Rincian Upah.
 * Dipakai halaman Detail Upah Karyawan dan (tahap K) tab Histori Upah di detail Data Karyawan.
 */
export function PayrollHistorySections({ employeeId, header }: PayrollHistorySectionsProps) {
  const thisYear = new Date().getFullYear();
  const [year, setYear] = useState(thisYear);
  const [range, setRange] = useState<MonthRange>(defaultRange);
  const [openPeriod, setOpenPeriod] = useState<string | null>(null);

  const history = useLoad(() => daftarUpahModule.historyRepository.history(employeeId, range.from, range.to), [employeeId, range.from, range.to]);
  const trend = useLoad(() => daftarUpahModule.historyRepository.trend(employeeId, year), [employeeId, year]);
  const employee = history.data?.employee ?? null;

  return (
    <div className="flex flex-col gap-5">
      {employee && header?.(employee)}
      <PayrollTrendCard
        year={year}
        years={[thisYear, thisYear - 1, thisYear - 2]}
        onYearChange={setYear}
        trend={trend.data}
        loading={trend.loading || trend.refreshing}
        error={trend.error}
      />
      <PayrollPeriodsCard
        employeeId={employeeId}
        employeeName={employee?.name ?? ""}
        range={range}
        defaultRange={defaultRange()}
        onRangeChange={setRange}
        history={history.data}
        loading={history.loading}
        refreshing={history.refreshing}
        error={history.error}
        onOpenPeriod={(item) => setOpenPeriod(item.period)}
      />
      {employee && <PayrollPeriodDialog employee={employee} period={openPeriod} onClose={() => setOpenPeriod(null)} />}
    </div>
  );
}
