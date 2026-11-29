"use client";

import { useMemo, useState } from "react";
import { CalendarCheck, Check, Download, ListChecks, PencilLine, Wrench } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";

import { BulkActionBar } from "@/components/shared/BulkActionBar";
import { BulkConfirmDialog } from "@/components/shared/BulkConfirmDialog";
import { ServerDataTable, type ServerTableQuery } from "@/components/shared/data-table";
import { PageError } from "@/components/shared/PageState";
import { absenBertandaModule } from "@/features/absen-bertanda";
import { useLoad } from "@/hooks/useLoad";
import { showBulkResult } from "@/lib/bulk-result";
import { ApiError } from "@/lib/http-client";

import type { AttendanceRecord, AttendanceRecordFilter } from "../domain/attendance-record";
import { rekapHadirModule } from "../rekap-hadir.factory";
import { AttendanceDayDialog } from "./AttendanceDayDialog";
import { manualCorrectionHref } from "./manual/manual-links";
import { ManualAttendanceSheet } from "./manual/ManualAttendanceSheet";
import { toRecordQuery } from "./record-query";
import { createRecordTableConfig, type RecordFilterOptions } from "./record-table-config";

interface RecordsTableSectionProps {
  filter: AttendanceRecordFilter;
  filterOptions: RecordFilterOptions;
  employeeHref: (employeeId: string) => string;
  /** Boleh menandai ditinjau / mengarahkan koreksi (absen-bertanda.tinjau) */
  canReview: boolean;
  /** Boleh membatalkan absen manual (absen-manual.kelola) */
  canManageManual: boolean;
  /** Dipanggil setelah tinjauan berubah (ringkasan & angka menu dimuat ulang) */
  onChanged: () => void;
}

type BulkAction = "review" | "correction" | null;

/**
 * RINCIAN ABSEN PER KARYAWAN: tabel 23 kolom yang dihalamankan server + aksi massal.
 *
 *   Rincian Absen per Karyawan  satu baris per karyawan per tanggal
 *   ┌ ServerDataTable (☐ + Karyawan tetap saat digeser) ───────────────────────────┐
 *   [2 absen dipilih ×                     [✓ Tandai Sudah Ditinjau] [✎ Koreksi Manual]]   <- bila ada yang dipilih
 *
 * Hanya baris yang punya absen bertanda yang bisa dipilih. Tandai Sudah Ditinjau hanya mengirim absen berstatus
 * Perlu Ditinjau; Koreksi Manual mengarahkan semua absen bertanda baris itu ke koreksi manual (Unggah Absensi).
 */
export function RecordsTableSection({ filter, filterOptions, employeeHref, canReview, canManageManual, onChanged }: RecordsTableSectionProps) {
  const [manualId, setManualId] = useState<string | null>(null);
  const [tableQuery, setTableQuery] = useState<ServerTableQuery | null>(null);
  // Baris yang dipilih beserta isinya, supaya rekap pilihan tetap lengkap walau pindah halaman.
  const [picked, setPicked] = useState<Record<string, AttendanceRecord>>({});
  const [detail, setDetail] = useState<AttendanceRecord | null>(null);
  const [bulk, setBulk] = useState<BulkAction>(null);
  const [busy, setBusy] = useState(false);

  const query = toRecordQuery(filter, tableQuery);
  const page = useLoad(
    () => (tableQuery ? rekapHadirModule.repository.list(query) : Promise.resolve(null)),
    [JSON.stringify(query), tableQuery !== null],
  );
  const rows = page.data?.items ?? [];

  const config = useMemo(
    () => createRecordTableConfig(filterOptions, { onOpenDetail: setDetail, onOpenManual: setManualId, employeeHref }),
    [filterOptions, employeeHref],
  );

  const selectedIds = Object.keys(picked);
  const selected = Object.values(picked);

  /** Pilihan berubah: simpan isi baris yang baru dipilih (dari halaman ini), buang yang tidak dipilih lagi. */
  function changeSelection(ids: string[]) {
    setPicked((previous) =>
      Object.fromEntries(
        ids
          .map((id) => [id, previous[id] ?? rows.find((record) => record.id === id)] as const)
          .filter((entry): entry is readonly [string, AttendanceRecord] => entry[1] !== undefined),
      ),
    );
  }
  const pendingEventIds = selected.flatMap((record) => record.review?.events.filter((event) => event.status === "pending").map((event) => event.id) ?? []);
  const allEventIds = selected.flatMap((record) => record.review?.events.map((event) => event.id) ?? []);

  async function runBulk(note: string) {
    setBusy(true);
    const ids = bulk === "review" ? pendingEventIds : allEventIds;
    try {
      if (bulk === "review") await absenBertandaModule.repository.review(ids, note);
      else await absenBertandaModule.repository.directCorrection(ids, note);
      showBulkResult({ succeeded: ids.length, failed: [], noun: "absen", verb: bulk === "review" ? "ditandai sudah ditinjau" : "diarahkan ke koreksi manual" });
      setBulk(null);
      setPicked({});
      page.reload();
      onChanged();
    } catch (error) {
      showBulkResult({
        succeeded: 0,
        failed: [{ id: "-", label: "Server", message: error instanceof ApiError ? error.message : "Terjadi kesalahan." }],
        noun: "absen",
        verb: bulk === "review" ? "ditandai ditinjau" : "diarahkan ke koreksi",
      });
    } finally {
      setBusy(false);
    }
  }

  const employeesSelected = new Set(selected.map((record) => record.employee.id)).size;
  const [exporting, setExporting] = useState(false);

  /** Ekspor Excel = semua baris yang cocok dengan periode, saringan, dan urutan tabel saat ini (23 kolom). */
  async function exportExcel() {
    setExporting(true);
    try {
      const fileName = await rekapHadirModule.repository.exportExcel(query, `Rekap Daftar Hadir ${filter.date_from} sd ${filter.date_to}.xlsx`);
      toast.success("Ekspor berhasil", { description: fileName });
    } catch (error) {
      toast.error("Ekspor gagal", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setExporting(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="typo-h3 text-fg-brand">Rincian Absen per Karyawan</h2>
          <span className="typo-body-s text-fg-tertiary">satu baris per karyawan per tanggal</span>
        </div>
        <Button variant="outline" size="sm" onClick={exportExcel} disabled={exporting || !tableQuery}>
          <Download />
          {exporting ? "Mengekspor..." : "Ekspor"}
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <p className="typo-body-s text-fg-tertiary">
            Jam online = waktu server; offline = jam HP (selalu ditandai Offline), jeda kirim tertulis di bawahnya. Jarak = jarak ke
            lokasi absen terdekat; merah = di luar area. Keterangan dihitung dari jadwal shift.
          </p>
          {page.error && <PageError message={page.error} />}
          <ServerDataTable
            config={config}
            rows={rows}
            rowCount={page.data?.meta.total ?? 0}
            onQueryChange={setTableQuery}
            loading={page.loading || page.refreshing}
            selection={
              canReview
                ? {
                    selectedIds,
                    onChange: changeSelection,
                    canSelect: (id) => Boolean(rows.find((record) => record.id === id)?.review ?? picked[id]),
                  }
                : undefined
            }
          />
        </CardContent>
      </Card>

      {canReview && (
        <BulkActionBar count={selected.length} noun="absen" onClear={() => setPicked({})}>
          <Button size="sm" variant="tonal" onClick={() => setBulk("review")} disabled={pendingEventIds.length === 0}>
            <Check />
            Tandai Sudah Ditinjau
          </Button>
          <Button size="sm" className="bg-warning text-white hover:bg-warning/90" onClick={() => setBulk("correction")}>
            <PencilLine />
            Koreksi Manual
          </Button>
        </BulkActionBar>
      )}

      <BulkConfirmDialog
        open={bulk !== null}
        onClose={() => setBulk(null)}
        busy={busy}
        icon={bulk === "review" ? ListChecks : Wrench}
        title={bulk === "review" ? `Tandai ${pendingEventIds.length} absen sudah ditinjau?` : `Arahkan ${allEventIds.length} absen ke koreksi manual?`}
        description={
          bulk === "review"
            ? "Hanya absen berstatus Perlu Ditinjau yang ditandai. Absen lain di baris terpilih tidak berubah."
            : "Absen terpilih ditandai Perlu Koreksi. Jam atau kode kehadiran diperbaiki lewat Koreksi Manual di Unggah Absensi."
        }
        stats={[
          { value: selected.length, label: "Baris dipilih" },
          { value: employeesSelected, label: "Karyawan" },
          { value: bulk === "review" ? pendingEventIds.length : allEventIds.length, label: "Absen bertanda" },
        ]}
        details={
          <ul className="divide-y divide-border">
            {selected.map((record) => (
              <li key={record.id} className="flex items-center justify-between gap-3 px-3 py-2 typo-body-s">
                <span>
                  <span className="text-fg-link">{record.employee.name}</span>
                  <span className="text-fg-tertiary"> · {record.date}</span>
                </span>
                <span className="text-fg-secondary">{record.review?.events.length ?? 0} absen bertanda</span>
              </li>
            ))}
          </ul>
        }
        impacts={
          bulk === "review"
            ? [{ icon: CalendarCheck, text: "Status tinjauan berubah menjadi Diterima; kehadiran hari itu tetap dihitung." }]
            : [{ icon: Wrench, text: "Baris muncul sebagai Perlu Koreksi sampai dikoreksi manual di Unggah Absensi." }]
        }
        notePlaceholder="Opsional. Catatan tinjauan."
        noteLabel="Catatan"
        confirmLabel={bulk === "review" ? "Tandai Sudah Ditinjau" : "Arahkan Koreksi"}
        confirmIcon={bulk === "review" ? Check : PencilLine}
        onConfirm={runBulk}
      />

      <AttendanceDayDialog
        target={detail ? { employee: detail.employee, date: detail.date, record: detail } : null}
        employeeHref={employeeHref}
        correctionHref={canManageManual ? manualCorrectionHref : undefined}
        onClose={() => setDetail(null)}
      />
      <ManualAttendanceSheet
        manualId={manualId}
        canCancel={canManageManual}
        onClose={() => setManualId(null)}
        onCancelled={() => {
          page.reload();
          onChanged();
        }}
      />
    </section>
  );
}
