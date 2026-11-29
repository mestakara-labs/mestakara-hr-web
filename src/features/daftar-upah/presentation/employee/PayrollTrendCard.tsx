"use client";

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { Spinner } from "@mestakara/ui/spinner";
import { cn } from "cn";

import { PageError } from "@/components/shared/PageState";

import type { PayrollTrend } from "../../domain/payroll-history";
import { millions, monthShort, rupiah } from "./payroll-format";

interface PayrollTrendCardProps {
  year: number;
  years: number[];
  onYearChange: (year: number) => void;
  trend: PayrollTrend | null;
  loading: boolean;
  error: string | null;
}

/**
 * TREN UPAH DITERIMA (desain v2): batang per bulan, label "2,83 jt" di atasnya.
 *
 *   Tren Upah Diterima                                                        [Tahun 2026 ▾]
 *   ▇ Mei  ▇ Jun  ▇ Jul  ▇ Agu  ▇ Sep  █ Okt (periode terakhir)  ┆ Nov (estimasi, garis putus)
 *   □ Periode dikunci  ■ Periode terakhir  ┆ Estimasi (periode berjalan)        Rata-rata Mei–Okt: Rp2.906.700/bulan
 *
 * Bulan tanpa data upah tidak digambar. Rata-rata hanya dari bulan yang sudah dikunci.
 */
export function PayrollTrendCard({ year, years, onYearChange, trend, loading, error }: PayrollTrendCardProps) {
  // Bulan tanpa upah (null / 0, mis. belum bekerja) tidak digambar.
  const months = (trend?.months ?? []).filter((month) => (month.net_pay ?? 0) > 0);
  const max = Math.max(1, ...months.map((month) => month.net_pay ?? 0));
  const locked = months.filter((month) => !month.is_estimate);
  const lastLocked = locked.at(-1)?.period ?? null;
  const estimate = months.find((month) => month.is_estimate);
  const average = locked.length ? Math.round(locked.reduce((sum, month) => sum + (month.net_pay ?? 0), 0) / locked.length) : null;
  const range = months.length ? `${monthShort(months[0].period)}–${monthShort(months.at(-1)!.period)} ${year}` : String(year);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Tren Upah Diterima {loading && <Spinner className="size-4 text-fg-tertiary" />}
        </CardTitle>
        <CardDescription>
          Upah bersih per bulan, {range}.{estimate ? " Bulan yang belum dikunci digambar putus-putus (estimasi)." : ""}
        </CardDescription>
        <CardAction>
          <NativeSelect aria-label="Tahun" value={year} onChange={(event) => onYearChange(Number(event.target.value))} className="w-36">
            {years.map((item) => (
              <NativeSelectOption key={item} value={item}>
                Tahun {item}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error && <PageError message={error} />}
        {!error && months.length === 0 && !loading && <p className="py-8 text-center typo-body-s text-fg-tertiary">Belum ada data upah pada tahun ini.</p>}
        {months.length > 0 && (
          <div className="overflow-x-auto">
            <div className="flex h-52 min-w-[36rem] items-end gap-3">
              {months.map((month) => {
                const height = Math.max(8, ((month.net_pay ?? 0) / max) * 100);
                const latest = month.period === lastLocked;
                return (
                  <div key={month.period} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                    <span className={cn("typo-body-s tabular-nums", month.is_estimate ? "text-fg-tertiary" : "text-fg-link")}>{millions(month.net_pay)}</span>
                    <div
                      className={cn(
                        "w-full rounded-t-md",
                        month.is_estimate ? "border-2 border-dashed border-border-strong bg-transparent" : latest ? "bg-success" : "bg-success-subtle",
                      )}
                      style={{ height: `${height}%` }}
                      title={`${month.period}: ${rupiah(month.net_pay)}${month.is_estimate ? " (estimasi)" : ""}`}
                    />
                    <span className="typo-body-s text-fg-secondary">{monthShort(month.period)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        {months.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 typo-body-s text-fg-secondary">
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-success-subtle" /> Periode dikunci
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm bg-success" /> Periode terakhir
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-3 rounded-sm border border-dashed border-border-strong" /> Estimasi (periode berjalan)
            </span>
            {average != null && (
              <span className="ml-auto text-fg-tertiary">
                Rata-rata {monthShort(locked[0].period)}–{monthShort(locked.at(-1)!.period)}: {rupiah(average)}/bulan
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
