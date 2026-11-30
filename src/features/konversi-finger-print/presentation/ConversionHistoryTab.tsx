"use client";

import { useState } from "react";
import { CalendarCheck, FingerprintPattern, TriangleAlert, Undo2, UserCheck } from "lucide-react";
import { toast } from "@mestakara/ui/sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageError } from "@/components/shared/PageState";
import { SummaryCard, SummaryCardGrid } from "@/components/shared/SummaryCard";
import { PeriodFilter } from "@/features/karyawan/ui";
import { FIRST_WAGE_YEAR } from "@/features/skema-upah";
import { useLoad } from "@/hooks/useLoad";
import { currentPeriod, periodLabel, toPeriodParam, type DataPeriod } from "@/lib/period-rules";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import { formatCount } from "../domain/fingerprint-rules";

import { conversionErrorOf } from "./conversion-error";
import { ConversionHistoryTable } from "./ConversionHistoryTable";

/**
 * Tab RIWAYAT KONVERSI:
 *
 *   [Konversi periode ini] [Karyawan Casual Terisi] [Hari Kerja dari Mesin] [Perlu Tindak Lanjut]
 *   📅 Periode [Oktober ▾][2026 ▾]
 *   Diunggah | File | Periode | Kelompok | ID Dibaca | Terisi | Hari K | Status | Aksi
 *
 * Hanya konversi terakhir per periode & kelompok yang "Diterapkan"; yang lama menjadi "Tergantikan".
 * Batalkan Penerapan meminta konfirmasi dulu.
 */
export function ConversionHistoryTab() {
  const [period, setPeriod] = useState<DataPeriod>(() => currentPeriod());
  const periodParam = toPeriodParam(period);
  const { data, loading, refreshing, error, reload } = useLoad(
    () => konversiFingerPrintModule.conversions.list({ period: periodParam }),
    [periodParam],
  );
  const [cancelTarget, setCancelTarget] = useState<FingerprintConversion | null>(null);

  async function cancelApply(conversion: FingerprintConversion) {
    setCancelTarget(null);
    try {
      const response = await konversiFingerPrintModule.conversions.cancelApply(conversion.id);
      const { restored_days, skipped_days, reactivated_conversions } = response.data;
      toast.success(response.message || "Penerapan dibatalkan", {
        description: [
          `${formatCount(restored_days)} tanggal dipulihkan`,
          skipped_days > 0 && `${formatCount(skipped_days)} tanggal dilewati karena sudah diubah`,
          reactivated_conversions.length > 0 &&
            `${reactivated_conversions.map((item) => item.file_name).join(", ")} kembali diterapkan`,
        ]
          .filter(Boolean)
          .join(" · "),
      });
      reload();
    } catch (cancelError) {
      toast.error(conversionErrorOf(cancelError).message);
    }
  }

  const kpi = data?.kpi;

  return (
    <>
      {kpi && (
        <SummaryCardGrid>
          <SummaryCard
            title={`Konversi ${periodLabel(period)}`}
            icon={FingerprintPattern}
            value={formatCount(kpi.conversions)}
            note={`${kpi.applied} diterapkan · ${kpi.drafts} draf belum selesai`}
          />
          <SummaryCard
            title="Karyawan Terisi"
            icon={UserCheck}
            value={formatCount(kpi.employees_filled)}
            note={`dari ${formatCount(kpi.active_employees)} karyawan aktif · ${formatCount(kpi.mobile_only)} lainnya dari aplikasi mobile`}
          />
          <SummaryCard
            title="Hari Kerja dari Mesin"
            icon={CalendarCheck}
            value={formatCount(kpi.k_days)}
            note={kpi.employees_filled > 0 ? `rata-rata ${Math.round(kpi.k_days / kpi.employees_filled)} hari/karyawan` : "belum ada yang diterapkan"}
          />
          <SummaryCard
            title="Perlu Tindak Lanjut"
            icon={TriangleAlert}
            tone="warning"
            value={formatCount(kpi.needs_action)}
            unit="draf"
            note={`${formatCount(kpi.unknown_ids)} ID tidak dikenal · ${formatCount(kpi.name_mismatches)} nama perlu konfirmasi`}
          />
        </SummaryCardGrid>
      )}

      <PeriodFilter value={period} onChange={setPeriod} firstYear={FIRST_WAGE_YEAR} loading={refreshing} />

      {error && <PageError message={error} />}
      {!error && (
        <ConversionHistoryTable
          conversions={data?.items ?? []}
          loading={loading || refreshing}
          onCancelApply={setCancelTarget}
        />
      )}

      <ConfirmDialog
        open={cancelTarget !== null}
        icon={Undo2}
        tone="warning"
        title="Batalkan Penerapan?"
        description={
          cancelTarget && (
            <>
              Daftar Hadir yang diisi dari <strong>{cancelTarget.file_name}</strong> dipulihkan ke data sebelum diterapkan.
              Tanggal yang sudah diubah pihak lain (mobile, koreksi manual, unggahan baru) tidak ikut dipulihkan. Konversi
              ini kembali menjadi draf.
            </>
          )
        }
        confirmLabel="Ya, Batalkan Penerapan"
        cancelLabel="Tidak"
        onConfirm={() => cancelTarget && cancelApply(cancelTarget)}
        onCancel={() => setCancelTarget(null)}
      />
    </>
  );
}
