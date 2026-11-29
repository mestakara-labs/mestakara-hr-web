"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@mestakara/ui/button";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { unggahAbsensiModule } from "../unggah-absensi.factory";
import type { AttendanceImportConfig, EmployeeCategoryConfig } from "../domain/attendance-rules";
import type { OvertimeEntryRow } from "../domain/attendance";
import type { PayrollRow } from "@/features/daftar-upah";

import { DwTargetSection } from "./DwTargetSection";
import { OvertimeCostCards } from "./OvertimeCostCards";
import { OvertimeDeleteDialog } from "./OvertimeDeleteDialog";
import { OvertimeEntryDialog, type OvertimeEntryTarget } from "./OvertimeEntryDialog";
import { OvertimeEntryTable, type OvertimeRowActions } from "./OvertimeEntryTable";

interface LemburTabProps {
  /** Lembur Reguler atau Lembur DW */
  config: AttendanceImportConfig;
  /** Kategori karyawan yang dibuka (Lembur DW hanya Casual) */
  category: EmployeeCategoryConfig;
  period: string;
  periodLabel: string;
  /** true = periode dikunci; tambah / ubah / hapus / rekomendasi dimatikan */
  locked: boolean;
  /** Baris Daftar Upah kategori ini untuk kartu biaya Lembur Reguler; null = masih dimuat / gagal */
  /** false = akun tanpa akses upah; kartu biaya tidak tampil */
  showCost: boolean;
  costRows: PayrollRow[] | null;
  costError: string | null;
  /** Dipanggil setelah data berubah (status tab dimuat ulang) */
  onChanged: () => void;
}

/**
 * Isi tab LEMBUR REGULER / LEMBUR DW di bawah kotak unggah:
 *
 *   Lembur Reguler: kartu ringkasan biaya                               -> OvertimeCostCards
 *   Lembur DW: kartu biaya + Target vs Upah Lembur DW + Hitung Rekomendasi -> DwTargetSection
 *   Daftar Lembur DW Karyawan Casual Oktober 2026                                [+ Tambah Lembur]
 *   (tabel OvertimeEntryTable; menu Aksi per baris = Edit / Hapus, alasan wajib, hasilnya bersumber Manual)
 *
 * Data dari unggahAbsensiModule.overtimeEntries.list({ period, type: lembur_reguler|lembur_dw, employee_category: casual|daily_worker }).
 */
export function LemburTab({ config, category, period, periodLabel, locked, showCost, costRows, costError, onChanged }: LemburTabProps) {
  const { data: rows, loading, error, reload } = useLoad(
    () => unggahAbsensiModule.overtimeEntries.list({ period, type: config.type, employee_category: category.value }),
    [period, config.type, category.value],
  );
  const isDw = config.type === "lembur_dw";

  const [editTarget, setEditTarget] = useState<OvertimeEntryTarget | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OvertimeEntryRow | null>(null);
  // Bertambah setiap kali baris lembur berubah -> ringkasan Target vs Upah dibuat ulang (diambil lagi).
  const [targetVersion, setTargetVersion] = useState(0);

  // useMemo: diteruskan ke konfigurasi kolom tabel yang dibuat ulang hanya kalau aksinya berubah.
  const actions = useMemo<OvertimeRowActions | null>(
    () =>
      locked
        ? null
        : { onEdit: (row) => setEditTarget({ mode: "edit", row }), onDelete: (row) => setDeleteTarget(row) },
    [locked],
  );

  /** Setelah baris diubah / dihapus / ditambah: daftar, ringkasan DW, dan status tab dimuat ulang. */
  function afterRowChanged() {
    reload();
    setTargetVersion((value) => value + 1);
    onChanged();
  }

  /** Setelah rekomendasi disimpan: ringkasan DW sudah memuat ulang sendiri. */
  function afterRecommendationSaved() {
    reload();
    onChanged();
  }

  return (
    <div className="flex flex-col gap-6">
      {showCost && !isDw && rows && (
        <OvertimeCostCards
          entries={rows}
          costRows={costRows}
          costError={costError}
          // Tetap & PKWT: skema upahnya belum tersedia (ditunda), kartu jam tetap tampil.
          costUnavailableNote={category.value === "permanent_pkwt" ? "Skema upah Karyawan Tetap & PKWT belum tersedia." : undefined}
        />
      )}

      {isDw && (
        <DwTargetSection
          key={targetVersion}
          period={period}
          periodLabel={periodLabel}
          locked={locked}
          onChanged={afterRecommendationSaved}
        />
      )}

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="typo-label-m text-fg-heading">
            Daftar {config.title} {category.label} {periodLabel}
          </h3>
          <Button variant="outline" onClick={() => setEditTarget({ mode: "add" })} disabled={locked}>
            <Plus />
            Tambah Lembur
          </Button>
        </div>

        {loading && <PageLoading label={`Memuat ${config.title.toLowerCase()}...`} />}
        {error && <PageError message={error} />}
        {rows && <OvertimeEntryTable rows={rows} actions={actions} />}
      </section>

      <OvertimeEntryDialog
        target={editTarget}
        overtimeType={isDw ? "dw" : "reguler"}
        category={category}
        title={config.title}
        period={period}
        periodLabel={periodLabel}
        onClose={() => setEditTarget(null)}
        onSaved={afterRowChanged}
      />
      <OvertimeDeleteDialog target={deleteTarget} onClose={() => setDeleteTarget(null)} onSaved={afterRowChanged} />
    </div>
  );
}
