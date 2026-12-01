"use client";

import { useEffect, useState } from "react";
import { CalendarCheck, Check, ChevronLeft, ChevronRight, Info, MoonStar, Search, TriangleAlert, Users } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@mestakara/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { PageError } from "@/components/shared/PageState";
import { SummaryCard, SummaryCardGrid } from "@/components/shared/SummaryCard";
import { TableBusyOverlay } from "@/components/shared/data-table";
import { subUnitModule } from "@/features/sub-unit";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";
import type { FingerprintConversion, PreviewFlagFilter, PreviewRow } from "../domain/fingerprint-conversion";
import { categoryLabel, formatCount, formatPeriod, partialFileNote } from "../domain/fingerprint-rules";

import { AttendanceGrid, GridLegend } from "./AttendanceGrid";
import { ApplyConfirmDialog } from "./ApplyConfirmDialog";
import { ResultDownloadButtons } from "./ResultDownloadButtons";
import { conversionErrorOf } from "./conversion-error";
import { ConversionContextBar } from "./ConversionContextBar";
import { ScanCalendarSheet } from "./ScanCalendarSheet";
import { StepFooter } from "./StepFooter";

/** Baris per halaman grid (desain: 8 karyawan). */
const PER_PAGE = 8;
const SEARCH_DELAY = 350;

const FLAG_OPTIONS: { value: PreviewFlagFilter; label: string }[] = [
  { value: "", label: "Semua tanda" },
  { value: "conflict", label: "Mengganti data lain" },
  { value: "from_mobile", label: "Sudah dari mobile" },
  { value: "carried_over", label: "Pulang shift malam" },
  { value: "night_scan_no_schedule", label: "Scan dini hari tanpa jadwal" },
];

interface PreviewStepProps {
  conversion: FingerprintConversion;
  readOnly: boolean;
  onBack: () => void;
  onApplied: () => void;
}

/**
 * LANGKAH 3: PRATINJAU DAFTAR HADIR (dihitung server dari scan + pemetaan + pengaturan saat ini).
 *
 *   [Karyawan Terisi] [Hari Kerja (K)] [Scan Dini Hari] [Mengganti Data Lain]
 *   ┌ Pratinjau Daftar Hadir Karyawan Casual — Oktober 2026          Tampilkan jam scan [  ] ┐
 *   │ [🔍 Cari nama / No. Reg...] [Semua subunit ▾] [Semua tanda ▾]                          │
 *   │ grid karyawan × tanggal (AttendanceGrid) · legenda · halaman                          │
 *   └─────────────────────────────────────────────────────────────────────────────────────────┘
 *   [← Kembali]                        [Unduh Excel (Template Daftar Hadir)] [✓ Terapkan ke Daftar Hadir]
 *
 * Terapkan membuka konfirmasi (ApplyConfirmDialog); setelah berhasil pindah ke langkah 4 (Selesai).
 */
export function PreviewStep({ conversion, readOnly, onBack, onApplied }: PreviewStepProps) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [subUnitId, setSubUnitId] = useState("");
  const [flag, setFlag] = useState<PreviewFlagFilter>("");
  const [page, setPage] = useState(1);
  const [showTimes, setShowTimes] = useState(false);
  const [calendarRow, setCalendarRow] = useState<PreviewRow | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [applying, setApplying] = useState(false);

  // Cari dikirim setelah berhenti mengetik; saringan baru selalu mulai dari halaman 1.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(typed.trim());
      setPage(1);
    }, SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [typed]);

  const subUnits = useLoad(() => subUnitModule.repository.list(), []);
  const { data, loading, refreshing, error } = useLoad(
    () =>
      konversiFingerPrintModule.conversions.preview(conversion.id, {
        search,
        sub_unit_id: subUnitId,
        flag,
        page,
        per_page: PER_PAGE,
      }),
    [conversion.id, search, subUnitId, flag, page],
  );

  const summary = data?.summary;
  const meta = data?.meta;
  const lastPage = meta ? Math.max(1, Math.ceil(meta.total / meta.per_page)) : 1;
  const firstNumber = meta ? (meta.page - 1) * meta.per_page + 1 : 1;
  const fileNote = data ? partialFileNote(data.dates, conversion.file_period_start, conversion.file_period_end) : null;

  async function apply() {
    setApplying(true);
    try {
      const response = await konversiFingerPrintModule.conversions.apply(conversion.id);
      setConfirmOpen(false);
      toast.success(response.message || `Daftar Hadir ${formatPeriod(conversion.period)} diperbarui`, {
        description: `${formatCount(response.data.employees_filled)} karyawan · ${formatCount(response.data.k_days)} hari K dari finger print`,
      });
      onApplied();
    } catch (applyError) {
      toast.error(conversionErrorOf(applyError).message);
    } finally {
      setApplying(false);
    }
  }

  return (
    <>
      <ConversionContextBar conversion={conversion} />

      {error && <PageError message={error} />}

      {summary && (
        <SummaryCardGrid>
          <SummaryCard
            title="Karyawan Terisi"
            icon={Users}
            value={formatCount(summary.employees_filled)}
            note={`${formatCount(summary.auto_count)} cocok otomatis + ${formatCount(summary.confirmed_count)} dicocokkan manual · ${formatCount(summary.without_fingerprint)} tanpa data finger print`}
          />
          <SummaryCard
            title="Hari Kerja (K)"
            icon={CalendarCheck}
            value={formatCount(summary.k_days)}
            note={
              summary.employees_filled > 0
                ? `rata-rata ${Math.round(summary.k_days / summary.employees_filled)} hari/karyawan · ${formatCount(summary.l_days_from_schedule)} hari L dari Jadwal Kerja`
                : "belum ada karyawan terisi"
            }
          />
          <SummaryCard
            title="Scan Dini Hari"
            icon={MoonStar}
            tone="info"
            value={formatCount(summary.carried_over_scans)}
            note={`dihitung sebagai pulang shift malam hari sebelumnya${summary.dropped_scans > 0 ? ` · ${formatCount(summary.dropped_scans)} dibuang (di luar rentang file)` : ""}`}
          />
          <SummaryCard
            title="Mengganti Data Lain"
            icon={TriangleAlert}
            tone="warning"
            value={formatCount(summary.conflict_count)}
            note={`tanggal dari pengajuan, mobile, atau koreksi manual menjadi K (data lama jadi referensi).${summary.k_over_limit > 0 ? ` ${formatCount(summary.k_over_limit)} hari K melebihi batas hari (peringatan).` : ""}`}
          />
        </SummaryCardGrid>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            Pratinjau Daftar Hadir {categoryLabel(conversion.employee_category)} — {formatPeriod(conversion.period)}
          </CardTitle>
          <CardDescription>
            Susunan sama dengan template Daftar Hadir di Unggah Absensi. Klik nama untuk melihat jam scan per tanggal; arahkan
            kursor ke sel untuk melihat jam scan.
          </CardDescription>
          <CardAction>
            <label className="flex items-center gap-2 typo-label-m text-fg-primary">
              <Switch checked={showTimes} onCheckedChange={setShowTimes} aria-label="Tampilkan jam scan" />
              Tampilkan jam scan
            </label>
          </CardAction>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <InputGroup className="sm:w-72">
              <InputGroupAddon>
                <Search className="size-4" />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder="Cari nama / No. Reg..."
                aria-label="Cari karyawan"
              />
            </InputGroup>
            <NativeSelect
              aria-label="Saring subunit"
              value={subUnitId}
              onChange={(event) => {
                setSubUnitId(event.target.value);
                setPage(1);
              }}
              className="sm:w-48"
            >
              <NativeSelectOption value="">Semua subunit</NativeSelectOption>
              {(subUnits.data ?? []).map((subUnit) => (
                <NativeSelectOption key={subUnit.id} value={subUnit.id}>
                  {subUnit.name}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <NativeSelect
              aria-label="Saring tanda"
              value={flag}
              onChange={(event) => {
                setFlag(event.target.value as PreviewFlagFilter);
                setPage(1);
              }}
              className="sm:w-52"
            >
              {FLAG_OPTIONS.map((option) => (
                <NativeSelectOption key={option.value} value={option.value}>
                  {option.label}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <span className="typo-body-s text-fg-tertiary sm:ml-auto">Geser ke samping untuk melihat semua tanggal →</span>
          </div>

          {fileNote && (
            <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 typo-body-s text-fg-secondary">
              <Info className="mt-0.5 size-4 shrink-0 text-fg-tertiary" />
              {fileNote} Kolom abu-abu tidak diubah saat diterapkan.
            </p>
          )}

          <div className="relative">
            {data && (
              <AttendanceGrid
                dates={data.dates}
                rows={data.rows}
                startNumber={firstNumber}
                showTimes={showTimes}
                onShowEmployee={setCalendarRow}
              />
            )}
            {data && data.rows.length === 0 && (
              <p className="py-6 text-center typo-body-s text-fg-tertiary">Tidak ada karyawan yang cocok dengan saringan.</p>
            )}
            <TableBusyOverlay show={loading || refreshing} />
          </div>

          <GridLegend />

          {meta && meta.total > 0 && (
            <div className="flex items-center justify-between gap-3 typo-body-s text-fg-secondary">
              <span>
                {firstNumber}–{Math.min(meta.page * meta.per_page, meta.total)} dari {formatCount(meta.total)} karyawan
              </span>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  <ChevronLeft />
                  Sebelumnya
                </Button>
                <span>
                  {page} / {lastPage}
                </span>
                <Button variant="ghost" size="sm" disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
                  Berikutnya
                  <ChevronRight />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <StepFooter backLabel="Kembali" onBack={onBack}>
        <ResultDownloadButtons conversion={conversion} />
        {!readOnly && (
          <Button onClick={() => setConfirmOpen(true)} disabled={!summary}>
            <Check />
            Terapkan ke Daftar Hadir
          </Button>
        )}
      </StepFooter>

      <ScanCalendarSheet row={calendarRow} period={conversion.period} onClose={() => setCalendarRow(null)} />
      {summary && (
        <ApplyConfirmDialog
          open={confirmOpen}
          conversion={conversion}
          summary={summary}
          unresolvedIds={conversion.action_count}
          applying={applying}
          onApply={apply}
          onClose={() => setConfirmOpen(false)}
        />
      )}
    </>
  );
}
