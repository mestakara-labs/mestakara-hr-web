"use client";

import { useState } from "react";
import { Badge } from "@mestakara/ui/badge";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";

import { unggahAbsensiModule } from "../unggah-absensi.factory";
import {
  describeEditor,
  describeReferences,
  findAttendanceCode,
  formatMinutes,
  SOURCE_LABELS,
  type AttendanceCodeInfo,
  type EmployeeCategoryConfig,
} from "../domain/attendance-rules";
import { formatDate, formatDateTime, isoWeekday } from "@/lib/date";
import type {
  AttendanceDayDetail,
  AttendanceSummaryRow,
  EmployeeAttendanceDetail,
  LastEditor,
} from "../domain/attendance";

import { AttendanceCorrectionDialog, type CorrectionTarget } from "./AttendanceCorrectionDialog";

interface AttendanceDetailSheetProps {
  /** Karyawan yang dilihat. null = panel tertutup. */
  target: AttendanceSummaryRow | null;
  /** Kategori karyawan (kode yang boleh dipakai & ada tidaknya lembur) */
  category: EmployeeCategoryConfig;
  /** Periode "YYYY-MM" dan namanya */
  period: string;
  periodLabel: string;
  /** true = periode dikunci; tanggal tidak bisa dikoreksi */
  locked: boolean;
  onClose: () => void;
  /** Dipanggil setelah koreksi (supaya rekap ikut dimuat ulang) */
  onChanged: () => void;
}

/**
 * Panel samping DETAIL ABSENSI satu karyawan pada satu periode:
 *
 *   Sen  Sel  Rab  Kam  Jum  Sab  Min
 *                  [1 K][2 K][3 L][4 -]       kotak abu-abu = belum/tidak aktif
 *   [5 K][6 S✎][7 K•][8 K◆][9 -ʀ] ...         ✎ = koreksi manual, • = dari aplikasi mobile, ◆ = Konversi Finger Print,
 *   (klik tanggal = Koreksi Absensi)          ʀ = ada referensi (data sumber lain yang diganti data lebih baru)
 *
 *   Lembur: Tanggal | Jenis | Jam | Durasi | Uraian | Sumber
 *   Referensi Data Lama: 9 Okt · berlaku "kosong" (Excel) · referensi: Mobile "K" · lembur mobile yang diganti
 *   Perubahan Terakhir: 6 Okt · S · Manual · Admin Gunung Mas · 17 Nov 2026 14.05
 *
 * Admin Sub Unit hanya melihat tanggal ketika karyawan bertugas di sub unitnya; tanggal lain
 * dikosongkan server (`is_accessible = false`) dan tampil dengan garis putus-putus.
 */
export function AttendanceDetailSheet({
  target,
  category,
  period,
  periodLabel,
  locked,
  onClose,
  onChanged,
}: AttendanceDetailSheetProps) {
  return (
    <Sheet open={target !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        {target && (
          <>
            <SheetHeader>
              <SheetTitle>Absensi {target.name}</SheetTitle>
              <SheetDescription>
                {target.registration_number ?? "tanpa No. Registrasi"} · {target.sub_unit?.name ?? "-"} · {periodLabel}
              </SheetDescription>
            </SheetHeader>

            {/* `key` = data diambil ulang setiap kali panel dibuka untuk karyawan / periode lain. */}
            <DetailContent
              key={`${target.id}-${period}`}
              target={target}
              category={category}
              period={period}
              locked={locked}
              onChanged={onChanged}
            />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function DetailContent({
  target,
  category,
  period,
  locked,
  onChanged,
}: {
  target: AttendanceSummaryRow;
  category: EmployeeCategoryConfig;
  period: string;
  locked: boolean;
  onChanged: () => void;
}) {
  const { data, loading, error, reload } = useLoad(
    () => unggahAbsensiModule.employeeAttendance.get(target.id, { period }),
    [target.id, period],
  );
  const [correction, setCorrection] = useState<CorrectionTarget | null>(null);

  if (loading) return <PageLoading label="Memuat absensi..." />;
  if (error || !data) return <PageError message={error ?? "Absensi gagal dimuat."} />;

  /** Klik satu tanggal -> koreksi (kalau karyawan aktif dan periode belum dikunci). */
  function openCorrection(day: AttendanceDayDetail) {
    if (!day.is_active || !day.is_accessible || locked) return;
    setCorrection({ employeeId: target.id, employeeName: target.name, day });
  }

  return (
    <div className="flex flex-col gap-6 px-4 pb-6">
      <section className="flex flex-col gap-3">
        <AttendanceCalendar days={data.days} locked={locked} onSelect={openCorrection} />
        <Legend codes={category.codes} />
        <p className="typo-body-s text-fg-tertiary">
          {locked
            ? "Periode sudah dikunci; absensi tidak bisa dikoreksi."
            : "Klik tanggal untuk mengoreksi kodenya. Yang berlaku data terakhir dari metode apa pun (unggahan, finger print, mobile, koreksi manual)."}
          {data.days.some((day) => day.references?.length) &&
            " Tanda ʀ = ada data sumber lain yang diganti data lebih baru (lihat Referensi Data Lama di bawah)."}
          {data.days.some((day) => !day.is_accessible) &&
            " Tanggal bergaris putus-putus adalah tanggal ketika karyawan bertugas di sub unit lain."}
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="typo-label-m text-fg-heading">Lembur ({data.overtime.length})</h3>
        {data.overtime.length === 0 ? (
          <p className="typo-body-s text-fg-tertiary">Tidak ada lembur pada periode ini.</p>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-border">
            <Table className="min-w-160">
              <TableHeader>
                <TableRow>
                  <TableHead>Tanggal</TableHead>
                  <TableHead>Jenis</TableHead>
                  <TableHead>Jam</TableHead>
                  <TableHead>Durasi</TableHead>
                  <TableHead>Uraian</TableHead>
                  <TableHead>Sumber</TableHead>
                  <TableHead>Terakhir Diubah</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.overtime.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(item.date)}</TableCell>
                    <TableCell>{item.overtime_type === "dw" ? "DW" : "Reguler"}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {item.start_time}–{item.end_time}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatMinutes(item.duration_minutes)}</TableCell>
                    <TableCell className="whitespace-normal">{item.description}</TableCell>
                    <TableCell>{SOURCE_LABELS[item.source]}</TableCell>
                    <TableCell className="whitespace-nowrap text-fg-secondary">
                      <LastChange by={item.updated_by} at={item.updated_at} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <ReplacedReferences days={data.days} overtime={data.replaced_overtime ?? []} />

      <LastChangedDays days={data.days} />

      <AttendanceCorrectionDialog
        target={correction}
        codes={category.codes}
        onClose={() => setCorrection(null)}
        onSaved={() => {
          reload();
          onChanged();
        }}
      />
    </div>
  );
}

/** "Rina (Admin Sub Unit · Gunung Mas) · 17 Nov 2026 14.05", atau "-" kalau belum pernah diubah user. */
function LastChange({ by, at }: { by: LastEditor | null | undefined; at: string | null | undefined }) {
  if (!by && !at) return <span className="text-fg-tertiary">-</span>;
  return <>{[by && describeEditor(by), at ? formatDateTime(at) : null].filter(Boolean).join(" · ")}</>;
}

/**
 * REFERENSI: data sumber lain yang DIGANTI data lebih baru (yang berlaku data terakhir dari metode apa pun). Bukan data
 * yang berlaku (tidak dihitung di rekap & upah), hanya untuk dibandingkan.
 *
 *   9 Okt 2026 · berlaku "kosong" (Excel) · referensi: Mobile "K" · Finger Print "K"
 *   Lembur: 12 Okt 2026 · Reguler · 17:00–19:00 · Mobile · diganti 30 Okt 2026 10.12
 */
function ReplacedReferences({
  days,
  overtime,
}: {
  days: AttendanceDayDetail[];
  overtime: NonNullable<EmployeeAttendanceDetail["replaced_overtime"]>;
}) {
  const referencedDays = days.filter((day) => day.references?.length);
  if (referencedDays.length === 0 && overtime.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="typo-label-m text-fg-heading">
        Referensi Data Lama ({referencedDays.length + overtime.length})
      </h3>
      <p className="typo-body-s text-fg-tertiary">
        Data dari sumber lain yang diganti data lebih baru. Tidak dihitung di rekap & upah; hanya untuk dibandingkan.
      </p>
      {referencedDays.length > 0 && (
        <ol className="flex flex-col gap-1 typo-body-s">
          {referencedDays.map((day) => (
            <li key={day.date} className="rounded-lg border border-border p-3">
              <span className="font-medium text-fg-primary">{formatDate(day.date)}</span>
              <span className="text-fg-secondary">
                {" · "}berlaku &quot;{day.status_code ?? "kosong"}&quot;
                {day.source && ` (${SOURCE_LABELS[day.source] ?? day.source})`} · referensi: {describeReferences(day.references)}
              </span>
            </li>
          ))}
        </ol>
      )}
      {overtime.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-border">
          <Table className="min-w-160">
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                <TableHead>Jenis</TableHead>
                <TableHead>Jam</TableHead>
                <TableHead>Uraian</TableHead>
                <TableHead>Sumber</TableHead>
                <TableHead>Diganti</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {overtime.map((item) => (
                <TableRow key={item.id} className="text-fg-secondary">
                  <TableCell className="whitespace-nowrap">{formatDate(item.date)}</TableCell>
                  <TableCell>{item.overtime_type === "dw" ? "DW" : "Reguler"}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {item.start_time}–{item.end_time}
                  </TableCell>
                  <TableCell className="whitespace-normal">{item.description}</TableCell>
                  <TableCell>{SOURCE_LABELS[item.source] ?? item.source}</TableCell>
                  <TableCell className="whitespace-nowrap">{formatDateTime(item.replaced_at)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}

/**
 * PERUBAHAN TERAKHIR per tanggal (absensi tidak menyimpan riwayat lengkap, hanya keadaan terakhir):
 * tanggal yang pernah diubah user, terbaru di atas.
 *
 *   5 Okt 2026 · S · Koreksi manual · Admin Gunung Mas · 17 Nov 2026 14.05
 */
function LastChangedDays({ days }: { days: AttendanceDayDetail[] }) {
  const changed = days
    .filter((day) => day.updated_at)
    .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));

  return (
    <section className="flex flex-col gap-2">
      <h3 className="typo-label-m text-fg-heading">Perubahan Terakhir ({changed.length})</h3>
      {changed.length === 0 ? (
        <p className="typo-body-s text-fg-tertiary">Belum ada tanggal yang diubah.</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {changed.map((day) => (
            <li key={day.date} className="rounded-lg border border-border p-3 typo-body-s">
              <p className="text-fg-primary">
                <span className="font-medium">{formatDate(day.date)}</span> · {day.status_code ?? "kosong"}
                {day.source && (
                  <>
                    {" · "}
                    <Badge variant="neutral" dot={false}>{SOURCE_LABELS[day.source]}</Badge>
                  </>
                )}
              </p>
              {day.notes && <p className="text-fg-secondary">&quot;{day.notes}&quot;</p>}
              <p className="text-fg-tertiary">
                <LastChange by={day.updated_by} at={day.updated_at} />
              </p>
            </li>
          ))}
        </ol>
      )}
      <p className="typo-body-s text-fg-tertiary">
        Hanya perubahan terakhir setiap tanggal yang disimpan, tanpa riwayat lengkap.
      </p>
    </section>
  );
}

/** Nama hari kolom kalender, mulai Senin. */
const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

/** Kalender satu bulan: satu kotak per tanggal berisi kode, warna menurut kode. */
function AttendanceCalendar({
  days,
  locked,
  onSelect,
}: {
  days: AttendanceDayDetail[];
  locked: boolean;
  onSelect: (day: AttendanceDayDetail) => void;
}) {
  // Kotak kosong sebelum tanggal 1, supaya tanggal 1 jatuh di kolom harinya (Senin = kolom pertama).
  const leadingBlanks = days.length > 0 ? isoWeekday(days[0].date) - 1 : 0;

  return (
    <div className="grid grid-cols-7 gap-1.5">
      {WEEKDAYS.map((name) => (
        <div key={name} className="text-center typo-body-s text-fg-tertiary">
          {name}
        </div>
      ))}
      {Array.from({ length: leadingBlanks }, (_, index) => (
        <div key={`blank-${index}`} />
      ))}
      {days.map((day) => {
        const code = findAttendanceCode(day.status_code);
        const visible = day.is_active && day.is_accessible;
        const canEdit = visible && !locked;

        return (
          <button
            key={day.date}
            type="button"
            onClick={() => onSelect(day)}
            disabled={!canEdit}
            title={
              !day.is_active
                ? "Karyawan tidak aktif"
                : !day.is_accessible
                  ? "Bertugas di sub unit lain"
                  : `${formatDate(day.date)}: ${code?.label ?? "kosong (tidak masuk)"}`
            }
            className={cn(
              "flex h-14 flex-col items-center justify-center rounded-md border border-border typo-body-s",
              !day.is_active && "bg-muted text-fg-tertiary opacity-60",
              day.is_active &&
                !day.is_accessible &&
                "border-dashed bg-muted/40 text-fg-tertiary",
              visible && (code?.className ?? "bg-surface text-fg-tertiary"),
              canEdit && "cursor-pointer hover:ring-2 hover:ring-border",
            )}
          >
            <span className="text-xs opacity-70">{Number(day.date.slice(8))}</span>
            <span className="font-medium">
              {visible ? (day.status_code ?? "-") : ""}
              {day.source === "manual" && " ✎"}
              {day.source === "mobile" && " •"}
              {day.source === "finger_print" && " ◆"}
              {visible && !!day.references?.length && " ʀ"}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Keterangan kode & tanda sumber di bawah kalender. */
function Legend({ codes }: { codes: AttendanceCodeInfo[] }) {
  return (
    <div className="flex flex-wrap gap-2 typo-body-s text-fg-secondary">
      {codes.map(({ code, label, className }) => (
        <span key={code} className={cn("rounded px-1.5 py-0.5", className)}>
          {code} {label}
        </span>
      ))}
      <span>- kosong (tidak masuk)</span>
      <span>✎ koreksi manual</span>
      <span>• aplikasi mobile</span>
      <span>◆ finger print</span>
      <span>ʀ ada referensi data lama</span>
    </div>
  );
}
