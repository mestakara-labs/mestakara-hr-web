"use client";

import { useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { toast } from "@mestakara/ui/sonner";
import { cn } from "cn";

import { DateRangeFilter } from "@/components/shared/DateRangeFilter";
import { TableBusyOverlay } from "@/components/shared/data-table";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { formatDayName, formatDate } from "@/lib/date";
import { dateRangeDays, type DateRange } from "@/lib/date-range-rules";
import { useLoad } from "@/hooks/useLoad";
import { ApiError } from "@/lib/http-client";

import type { ClockNoteCode } from "../../domain/attendance-record";
import { CLOCK_NOTE_LABEL, CLOCK_NOTE_TONE, displayTime, RECORDS_PER_PAGE } from "../../domain/attendance-record-rules";
import type { EmployeeRecordRow, EmployeeRecordSummary } from "../../domain/employee-attendance";
import { rekapHadirModule } from "../../rekap-hadir.factory";

/** Batas rentang dari server. */
const MAX_DAYS = 92;

const SOURCE_LABEL: Record<NonNullable<EmployeeRecordRow["source"]>, string> = {
  mobile: "Mobile",
  supervisor: "Mobile",
  manual: "Manual",
  import: "Excel",
};

interface EmployeeRecordsCardProps {
  employeeId: string;
  range: DateRange;
  onRangeChange: (range: DateRange) => void;
  /** Tombol Lihat Rincian */
  onOpenRow: (row: EmployeeRecordRow) => void;
  /** Tombol tambahan di samping Ekspor */
  action?: ReactNode;
}

/** Selisih "HH:MM" -> "8 j 21 m". */
function durationText(row: EmployeeRecordRow): string {
  if (!row.clock_in || !row.clock_out) return "-";
  const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const total = minutes(row.clock_out.time) - minutes(row.clock_in.time);
  if (total <= 0) return "-";
  return `${Math.floor(total / 60)} j ${total % 60} m`;
}

/**
 * Keterangan baris:
 *   L -> "Libur" · I/S/C -> "Izin/Sakit/Cuti disetujui"
 *   K/DW dengan absen -> keterangan absennya (Tepat waktu / Terlambat ...), tanpa absen (mis. dari Unggah Absensi Excel) -> "Kerja"
 *   tanpa kode & tanpa absen -> "Tidak hadir"
 */
function noteOf(row: EmployeeRecordRow): { code: ClockNoteCode | "permit" | "off" | "work"; label: string; tone: "success" | "warning" | "danger" | "neutral" | "info" } {
  if (row.attendance_code === "L") return { code: "off", label: "Libur", tone: "neutral" };
  if (["I", "S", "C"].includes(row.attendance_code ?? "")) {
    const label = { I: "Izin", S: "Sakit", C: "Cuti" }[row.attendance_code as "I" | "S" | "C"];
    return { code: "permit", label: `${label} disetujui`, tone: "info" };
  }
  const present = row.attendance_code === "K" || row.attendance_code === "DW";
  // Hadir tanpa absen masuk (mis. hanya absen pulang oleh atasan) -> keterangan jam pulang.
  const clockNote = row.clock_in?.note ?? (present ? row.clock_out?.note : null);
  if (clockNote) return { code: clockNote.code, label: clockNote.label, tone: CLOCK_NOTE_TONE[clockNote.code] };
  if (present) return { code: "work", label: "Kerja", tone: "success" };
  return { code: "absent", label: CLOCK_NOTE_LABEL.absent, tone: CLOCK_NOTE_TONE.absent };
}

const NOTE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: "work", label: "Kerja" },
  { value: "on_time", label: "Tepat waktu" },
  { value: "late", label: "Terlambat" },
  { value: "absent", label: "Tidak hadir" },
  { value: "permit", label: "Izin / Sakit / Cuti" },
  { value: "off", label: "Libur" },
];

/**
 * DAFTAR KEHADIRAN satu karyawan (desain v2):
 *
 *   Daftar Kehadiran
 *   📅 Periode [1 Nov 2026] – [22 Nov 2026] [Semua keterangan ▾]                 ↺ Bulan Ini
 *   [Hari Kerja] [Hadir] [Terlambat] [Izin/Sakit/Cuti] [Di Luar Area] [Lembur]                        [⤓ Ekspor]
 *   Tanggal | Shift | Kode | Masuk | Pulang | Durasi | Lokasi Absen | Keterangan | Sumber | [Lihat Rincian]
 *   Tampilkan 10 hari · 1–10 dari 22 hari                          ‹ Sebelumnya 1 2 3 Berikutnya ›
 *
 * Satu permintaan per rentang (maks. 92 hari); saringan keterangan & halaman dihitung di browser.
 */
export function EmployeeRecordsCard({ employeeId, range, onRangeChange, onOpenRow, action }: EmployeeRecordsCardProps) {
  const tooLong = dateRangeDays(range) > MAX_DAYS;
  const records = useLoad(
    () => (tooLong ? Promise.resolve(null) : rekapHadirModule.employeeRepository.records(employeeId, range.from, range.to)),
    [employeeId, range.from, range.to, tooLong],
  );
  const [noteFilter, setNoteFilter] = useState("");
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);

  async function exportExcel() {
    setExporting(true);
    try {
      const fileName = await rekapHadirModule.employeeRepository.exportExcel(
        employeeId,
        range.from,
        range.to,
        `Daftar Kehadiran ${range.from} sd ${range.to}.xlsx`,
      );
      toast.success("Ekspor berhasil", { description: fileName });
    } catch (error) {
      toast.error("Ekspor gagal", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." });
    } finally {
      setExporting(false);
    }
  }

  const rows = (records.data?.items ?? []).filter((row) => !noteFilter || noteOf(row).code === noteFilter);
  const pageCount = Math.max(1, Math.ceil(rows.length / RECORDS_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const visible = rows.slice((currentPage - 1) * RECORDS_PER_PAGE, currentPage * RECORDS_PER_PAGE);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daftar Kehadiran</CardTitle>
        <CardAction className="flex flex-wrap gap-2">
          {action}
          <Button variant="outline" size="sm" onClick={exportExcel} disabled={exporting || tooLong}>
            <Download />
            {exporting ? "Mengekspor..." : "Ekspor"}
          </Button>
        </CardAction>
        <CardDescription>
          Periode awal mengikuti halaman Rekap Daftar Hadir dan bisa diubah. Klik Lihat Rincian untuk melihat detail absen pada tanggal itu.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <DateRangeFilter
          embedded
          value={range}
          onChange={(next) => {
            onRangeChange(next);
            setPage(1);
          }}
          loading={records.refreshing}
          note={tooLong ? <span className="text-fg-danger">Rentang tanggal maksimal {MAX_DAYS} hari.</span> : undefined}
        >
          <NativeSelect
            aria-label="Keterangan"
            value={noteFilter}
            onChange={(event) => {
              setNoteFilter(event.target.value);
              setPage(1);
            }}
            className="w-52"
          >
            <NativeSelectOption value="">Semua keterangan</NativeSelectOption>
            {NOTE_FILTER_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </DateRangeFilter>

        {records.loading && <PageLoading label="Memuat daftar kehadiran..." />}
        {records.error && <PageError message={records.error} />}
        {records.data && (
          <>
            <RecordStats summary={records.data.summary} />

            <div className="relative">
              <div className="overflow-x-auto rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Shift</TableHead>
                      <TableHead>Kode</TableHead>
                      <TableHead>Masuk</TableHead>
                      <TableHead>Pulang</TableHead>
                      <TableHead>Durasi</TableHead>
                      <TableHead>Lokasi Absen</TableHead>
                      <TableHead>Keterangan</TableHead>
                      <TableHead>Sumber</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={10} className="py-8 text-center typo-body-s text-fg-tertiary">
                          Tidak ada data kehadiran pada periode ini.
                        </TableCell>
                      </TableRow>
                    ) : (
                      visible.map((row) => <RecordRow key={row.id} row={row} onOpen={onOpenRow} />)
                    )}
                  </TableBody>
                </Table>
              </div>
              <TableBusyOverlay show={records.refreshing} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 typo-body-s text-fg-secondary">
              <span>
                {rows.length === 0
                  ? "0 hari"
                  : `Tampilkan ${RECORDS_PER_PAGE} hari · ${(currentPage - 1) * RECORDS_PER_PAGE + 1}–${(currentPage - 1) * RECORDS_PER_PAGE + visible.length} dari ${rows.length} hari`}
              </span>
              {pageCount > 1 && (
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                    <ChevronLeft />
                    Sebelumnya
                  </Button>
                  {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
                    <Button
                      key={number}
                      variant={number === currentPage ? "tonal" : "ghost"}
                      size="sm"
                      onClick={() => setPage(number)}
                      aria-current={number === currentPage ? "page" : undefined}
                    >
                      {number}
                    </Button>
                  ))}
                  <Button variant="ghost" size="sm" disabled={currentPage === pageCount} onClick={() => setPage(currentPage + 1)}>
                    Berikutnya
                    <ChevronRight />
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/** Kartu Lembur: "3,5 jam" atau "0 jam · tidak ada lembur". */
function overtimeStat(minutes: number): { label: string; value: number | string; unit: string; note: string; tone: string } {
  const hours = Math.round((minutes / 60) * 10) / 10;
  return {
    label: "Lembur",
    value: hours.toLocaleString("id-ID"),
    unit: "jam",
    note: minutes > 0 ? "lembur tercatat" : "tidak ada lembur",
    tone: "text-fg-heading",
  };
}

/** 6 kartu kecil ringkasan periode (kartu ke-6 Lembur bila backend mengirim overtime_minutes, selain itu Tidak Hadir). */
function RecordStats({ summary }: { summary: EmployeeRecordSummary }) {
  const rate = summary.work_days ? Math.round((summary.present / summary.work_days) * 100) : 0;
  const stats: { label: string; value: number | string; unit: string; note: string; tone: string }[] = [
    { label: "Hari Kerja", value: summary.work_days, unit: "hari", note: "sesuai jadwal regu", tone: "text-fg-heading" },
    { label: "Hadir", value: summary.present, unit: "hari", note: `${rate}% kehadiran`, tone: "text-fg-success" },
    { label: "Terlambat", value: summary.late, unit: "kali", note: "masuk lewat toleransi", tone: "text-fg-warning" },
    { label: "Izin / Sakit / Cuti", value: summary.permit_sick_leave, unit: "hari", note: "sudah disetujui", tone: "text-fg-info" },
    { label: "Di Luar Area", value: summary.outside_area, unit: "absen", note: "absen di luar radius", tone: "text-fg-danger" },
    summary.overtime_minutes === undefined
      ? { label: "Tidak Hadir", value: summary.absent, unit: "hari", note: "tanpa keterangan", tone: "text-fg-danger" }
      : overtimeStat(summary.overtime_minutes),
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-lg border border-border p-3">
          <p className="typo-body-s text-fg-tertiary">{stat.label}</p>
          <p className="flex items-baseline gap-1">
            <span className={cn("typo-h3 tabular-nums", stat.tone)}>{stat.value}</span>
            <span className="typo-body-s text-fg-secondary">{stat.unit}</span>
          </p>
          <p className="typo-body-s text-fg-tertiary">{stat.note}</p>
        </div>
      ))}
    </div>
  );
}

function RecordRow({ row, onOpen }: { row: EmployeeRecordRow; onOpen: (row: EmployeeRecordRow) => void }) {
  const note = noteOf(row);
  const clock = row.clock_in ?? row.clock_out;
  const offline = row.flags.includes("offline");
  const recorder = row.recorded_by && row.recorded_by.type !== "self" ? row.recorded_by : null;

  return (
    <TableRow>
      <TableCell className="whitespace-nowrap">
        {formatDayName(row.date)}, {formatDate(row.date)}
      </TableCell>
      <TableCell>
        {row.shift ? (
          <Badge variant="success" dot={false}>
            {row.shift.code}
          </Badge>
        ) : (
          "-"
        )}
      </TableCell>
      <TableCell>
        {row.attendance_code ? (
          <Badge variant={row.attendance_code === "K" ? "success" : row.attendance_code === "L" ? "neutral" : "info"} dot={false}>
            {row.attendance_code}
          </Badge>
        ) : (
          "-"
        )}
      </TableCell>
      <TableCell className="tabular-nums">{displayTime(row.clock_in?.time)}</TableCell>
      <TableCell className="tabular-nums">{displayTime(row.clock_out?.time)}</TableCell>
      <TableCell className="whitespace-nowrap">{durationText(row)}</TableCell>
      <TableCell className="min-w-56">
        <p>{clock?.location_name ?? "-"}</p>
        {clock && (
          <p className="typo-body-s text-fg-tertiary">
            {recorder
              ? `diabsenkan ${recorder.name ?? ""}`.trim()
              : clock.distance_m !== null
                ? `${clock.distance_m} m dari titik`
                : row.mode === "field_duty"
                  ? "dinas luar"
                  : "tanpa cek area"}
          </p>
        )}
      </TableCell>
      <TableCell>
        <Badge variant={note.tone}>{note.label}</Badge>
      </TableCell>
      <TableCell className="min-w-28">
        <p>{row.source ? SOURCE_LABEL[row.source] : "-"}</p>
        {offline && row.clock_in?.received_at && <p className="typo-body-s text-fg-tertiary">offline · terkirim belakangan</p>}
        {recorder && <p className="typo-body-s text-fg-tertiary">absen oleh atasan</p>}
      </TableCell>
      <TableCell className="text-right">
        <Button variant="outline" size="sm" onClick={() => onOpen(row)}>
          Lihat Rincian
        </Button>
      </TableCell>
    </TableRow>
  );
}
