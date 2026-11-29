"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleHelp, Clock, Info, RotateCcw, TrendingDown, TrendingUp } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";
import { Textarea } from "@mestakara/ui/textarea";

import { FieldNote } from "@/components/shared/FieldNote";
import { RequiredMark } from "@/components/shared/RequiredMark";
import { TimeInput } from "@/components/shared/TimeInput";
import { MONTH_NAMES } from "@/lib/date";
import { ApiError } from "@/lib/http-client";
import { toHourMinute } from "@/lib/time";

import type { OvertimeCalculateResult, OvertimeRequest } from "../domain/overtime-request";
import {
  ADJUSTMENT_REASONS,
  displayClock,
  exceedsClockOut,
  hoursLabel,
  OTHER_REASON,
  rupiahLabel,
  signedHoursLabel,
  signedRupiahLabel,
  timeRangeLabel,
} from "../domain/overtime-request-rules";
import { approvalLemburModule } from "../approval-lembur.factory";
import { CalculationBreakdown } from "./CalculationBreakdown";

interface AdjustOvertimeDialogProps {
  /** Lembur yang disesuaikan; null = tertutup */
  request: OvertimeRequest | null;
  onClose: () => void;
  /** Dipanggil setelah disetujui (tabel / detail dimuat ulang) */
  onApproved: () => void;
}

/** "Sen, 9 Nov 2026" */
const dayLabel = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/**
 * ALUR SESUAIKAN LEMBUR (desain v2 "Alur Sesuaikan 1–3"):
 *
 *   1. Sesuaikan Lembur: ringkasan pengajuan, Jam Mulai & Selesai (tidak boleh melewati absen pulang), durasi disetujui
 *      (dibulatkan server), PERHITUNGAN LEMBUR (POST /calculate), alasan penyesuaian (wajib), catatan untuk karyawan.
 *      [Batal] [↺ Kembalikan ke Jam Diajukan]                                           [→ Lanjutkan]
 *   2. "Penyesuaian lembur sudah sesuai?": Diajukan vs Setelah Penyesuaian (jam, durasi, biaya), alasan, info notifikasi.
 *      [← Ubah Lagi]  [Tidak, Jangan Setujui]                                           [✓ Ya, Setujui 2,5 Jam]
 *   3. Toast "Lembur disetujui".
 *
 * Biaya tidak pernah dihitung di sini; pengali & pembulatan dari Pengaturan Lembur (server).
 */
export function AdjustOvertimeDialog({ request, onClose, onApproved }: AdjustOvertimeDialogProps) {
  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-xl">
        {request && <AdjustBody key={request.id} request={request} onClose={onClose} onApproved={onApproved} />}
      </DialogContent>
    </Dialog>
  );
}

function AdjustBody({ request, onClose, onApproved }: { request: OvertimeRequest; onClose: () => void; onApproved: () => void }) {
  const [step, setStep] = useState<1 | 2>(1);
  // Jam dari server dirapikan ke "HH:MM" supaya yang dikirim saat disesuaikan tidak berdetik.
  const [start, setStart] = useState(toHourMinute(request.requested.start));
  const [end, setEnd] = useState(toHourMinute(request.requested.end));
  const [reasonChoice, setReasonChoice] = useState<string>(exceedsClockOut(request.requested.end, request.clock_out_at) ? ADJUSTMENT_REASONS[0] : "");
  const [otherReason, setOtherReason] = useState("");
  const [note, setNote] = useState("");
  const [calc, setCalc] = useState<OvertimeCalculateResult | null>(null);
  const [calcError, setCalcError] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const changed = start !== toHourMinute(request.requested.start) || end !== toHourMinute(request.requested.end);
  const reason = reasonChoice === OTHER_REASON ? otherReason.trim() : reasonChoice;
  const endTooLate = exceedsClockOut(end, request.clock_out_at);

  // Hitung ulang (server) setiap jam berubah; jeda singkat supaya tidak memanggil server di setiap ketukan.
  useEffect(() => {
    if (!start || !end) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setCalculating(true);
      try {
        const result = await approvalLemburModule.repository.calculate(request.id, start, end);
        if (!cancelled) {
          setCalc(result);
          setCalcError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setCalc(null);
          setCalcError(error instanceof ApiError ? error.message : "Perhitungan gagal. Silakan coba lagi.");
        }
      } finally {
        if (!cancelled) setCalculating(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [request.id, start, end]);

  const minutes = calc?.duration_minutes ?? null;
  const minutesDiff = minutes === null ? 0 : minutes - request.requested.duration_minutes;
  const approvedEnd = minutes === null ? end : addMinutes(start, minutes);
  const payrollMonth = `${MONTH_NAMES[Number(request.date.slice(5, 7)) - 1]} ${request.date.slice(0, 4)}`;

  function next() {
    if (changed && !reason) {
      setReasonError("Alasan penyesuaian wajib diisi");
      return;
    }
    setReasonError(null);
    setStep(2);
  }

  async function approve() {
    setSaving(true);
    try {
      await approvalLemburModule.repository.approve(
        request.id,
        changed ? { start, end, adjustment_reason: reason, note_for_employee: note.trim() || undefined } : { note_for_employee: note.trim() || undefined },
      );
      toast.success(`Lembur ${request.employee.name} disetujui ${hoursLabel(minutes ?? request.requested.duration_minutes)}`, {
        description: changed ? "Penyesuaian jam tercatat di Log Audit; karyawan menerima notifikasi." : "Karyawan menerima notifikasi.",
      });
      onApproved();
      onClose();
    } catch (error) {
      toast.error("Lembur gagal disetujui", { description: error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi." });
      setStep(1);
    } finally {
      setSaving(false);
    }
  }

  const subtitle = `${request.employee.name} · ${dayLabel(request.date)}${request.employee.work_group_name ? ` · ${request.employee.work_group_name}` : ""}`;

  if (step === 2) {
    return (
      <>
        <DialogHeader>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success-subtle text-fg-success">
              <CircleHelp className="size-5" />
            </span>
            <div>
              <DialogTitle>Penyesuaian lembur sudah sesuai?</DialogTitle>
              <DialogDescription>{subtitle}. Periksa sekali lagi sebelum lembur disetujui.</DialogDescription>
            </div>
          </div>
        </DialogHeader>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full typo-body-m">
            <thead className="bg-subtle typo-body-s text-fg-tertiary">
              <tr>
                <th className="px-4 py-2 text-left font-normal" />
                <th className="px-4 py-2 text-left font-normal">Diajukan</th>
                <th className="px-4 py-2 text-left font-normal">Setelah Penyesuaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              <CompareRow label="Jam" before={timeRangeLabel(request.requested)} after={`${displayClock(start)}–${displayClock(approvedEnd)}`} />
              <CompareRow label="Durasi" before={hoursLabel(request.requested.duration_minutes)} after={hoursLabel(minutes)} />
              <CompareRow label="Biaya" before={rupiahLabel(request.requested_cost)} after={rupiahLabel(calc?.cost)} />
            </tbody>
          </table>
        </div>
        {changed && (
          <p className="grid grid-cols-[6rem_1fr] gap-2 typo-body-s">
            <span className="text-fg-tertiary">Alasan</span>
            <span className="text-fg-primary">
              {reason}
              {request.clock_out_at ? ` (absen pulang ${displayClock(request.clock_out_at)})` : ""}.
            </span>
          </p>
        )}
        <p className="flex gap-2 rounded-xl bg-info-subtle p-3 typo-body-s text-fg-info">
          <Info className="mt-0.5 size-4 shrink-0" />
          Bila disetujui, karyawan dan atasan menerima notifikasi jam yang disetujui{changed ? " beserta alasannya" : ""}. Lembur masuk Daftar Upah{" "}
          {payrollMonth}
          {changed ? " dan penyesuaian tercatat di Log Audit" : ""}.
        </p>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="outline" onClick={() => setStep(1)} disabled={saving}>
            <ArrowLeft />
            Ubah Lagi
          </Button>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={onClose} disabled={saving}>
              Tidak, Jangan Setujui
            </Button>
            <Button onClick={approve} disabled={saving}>
              {saving ? <Spinner /> : <Check />}
              Ya, Setujui {hoursLabel(minutes)}
            </Button>
          </div>
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      <DialogHeader>
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning-subtle text-fg-warning">
            <Clock className="size-5" />
          </span>
          <div>
            <DialogTitle>Sesuaikan Lembur</DialogTitle>
            <DialogDescription>{subtitle}</DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <dl className="grid grid-cols-[8rem_1fr] gap-x-3 gap-y-1.5 rounded-xl bg-subtle p-4 typo-body-s">
        <dt className="text-fg-tertiary">Jam Diajukan</dt>
        <dd className="text-fg-primary">
          {timeRangeLabel(request.requested)} ({hoursLabel(request.requested.duration_minutes)})
        </dd>
        <dt className="text-fg-tertiary">Shift Hari Itu</dt>
        <dd className="text-fg-primary">{request.shift ? `${request.shift.name} ${displayClock(request.shift.start)}–${displayClock(request.shift.end)}` : "-"}</dd>
        <dt className="text-fg-tertiary">Absen Pulang</dt>
        <dd className="text-fg-primary">{request.clock_out_at ? displayClock(request.clock_out_at) : "Belum ada"}</dd>
        <dt className="text-fg-tertiary">Alasan Lembur</dt>
        <dd className="text-fg-primary">{request.reason ?? "-"}</dd>
      </dl>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="ot_start">
            Jam Mulai Lembur <RequiredMark />
          </FieldLabel>
          <TimeInput id="ot_start" value={start} onChange={setStart} />
        </Field>
        <Field data-invalid={endTooLate}>
          <FieldLabel htmlFor="ot_end">
            Jam Selesai Lembur <RequiredMark />
          </FieldLabel>
          <TimeInput id="ot_end" value={end} onChange={setEnd} aria-invalid={endTooLate} />
          {request.clock_out_at && <FieldNote>tidak boleh melewati absen pulang ({displayClock(request.clock_out_at)}).</FieldNote>}
        </Field>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 typo-body-s">
        <span className="flex items-center gap-2 text-fg-secondary">
          Durasi disetujui <span className="typo-label-l text-fg-link">{hoursLabel(minutes)}</span>
          {minutes !== null && minutesDiff !== 0 && (
            <Badge variant="warning" dot={false}>
              {signedHoursLabel(minutesDiff)} dari pengajuan
            </Badge>
          )}
          {calculating && <Spinner className="size-4 text-fg-tertiary" />}
        </span>
        <span className="text-fg-tertiary">Dibulatkan sesuai Pengaturan Lembur</span>
      </div>

      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <p className="typo-overline text-fg-tertiary">Perhitungan Lembur</p>
        {calcError && <p className="typo-body-s text-fg-danger">{calcError}</p>}
        {calc?.calculation ? (
          <>
            <CalculationBreakdown calculation={calc.calculation} start={start} />
            <div className="flex flex-col gap-1 border-t border-border pt-3 typo-body-s">
              <div className="flex justify-between gap-3">
                <span className="text-fg-primary">Biaya setelah penyesuaian (dibulatkan)</span>
                <span className="typo-label-l text-fg-link">{rupiahLabel(calc.cost)}</span>
              </div>
              <div className="flex justify-between gap-3 text-fg-tertiary">
                <span>Biaya diajukan ({hoursLabel(request.requested.duration_minutes)})</span>
                <span>{rupiahLabel(request.requested_cost)}</span>
              </div>
            </div>
            {calc.cost_difference != null && calc.cost_difference !== 0 && (
              <p
                className={
                  calc.cost_difference < 0
                    ? "flex items-center gap-2 rounded-lg bg-success-subtle px-3 py-2 typo-body-s text-fg-success"
                    : "flex items-center gap-2 rounded-lg bg-warning-subtle px-3 py-2 typo-body-s text-fg-warning"
                }
              >
                {calc.cost_difference < 0 ? <TrendingDown className="size-4" /> : <TrendingUp className="size-4" />}
                Selisih {signedRupiahLabel(calc.cost_difference)} dari pengajuan
              </p>
            )}
          </>
        ) : (
          !calcError && (
            <p className="typo-body-s text-fg-tertiary">
              {calc && !calc.calculation ? "Biaya hanya terlihat oleh pengguna dengan hak kelola upah." : "Menghitung..."}
            </p>
          )
        )}
      </div>

      <Field data-invalid={Boolean(reasonError)}>
        <FieldLabel htmlFor="ot_reason">Alasan Penyesuaian {changed && <RequiredMark />}</FieldLabel>
        <NativeSelect id="ot_reason" value={reasonChoice} onChange={(event) => setReasonChoice(event.target.value)} aria-invalid={Boolean(reasonError)}>
          <NativeSelectOption value="">Pilih alasan...</NativeSelectOption>
          {ADJUSTMENT_REASONS.map((item) => (
            <NativeSelectOption key={item} value={item}>
              {item}
            </NativeSelectOption>
          ))}
          <NativeSelectOption value={OTHER_REASON}>{OTHER_REASON}</NativeSelectOption>
        </NativeSelect>
        {reasonChoice === OTHER_REASON && (
          <Textarea value={otherReason} onChange={(event) => setOtherReason(event.target.value)} rows={2} maxLength={1000} placeholder="Tulis alasan penyesuaian." />
        )}
        {reasonError && <p className="typo-body-s text-fg-danger">{reasonError}</p>}
      </Field>

      <Field>
        <FieldLabel htmlFor="ot_note">Catatan untuk Karyawan</FieldLabel>
        <Textarea
          id="ot_note"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={request.clock_out_at ? `Cth. Absen pulang tercatat ${displayClock(request.clock_out_at)}, sehingga lembur dihitung sampai jam itu.` : "Opsional."}
        />
      </Field>

      <DialogFooter className="gap-2 sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="ghost"
            disabled={!changed}
            onClick={() => {
              setStart(request.requested.start);
              setEnd(request.requested.end);
            }}
          >
            <RotateCcw />
            Kembalikan ke Jam Diajukan
          </Button>
        </div>
        <Button onClick={next} disabled={calculating || calc === null || Boolean(calcError)}>
          <ArrowRight />
          Lanjutkan
        </Button>
      </DialogFooter>
    </>
  );
}

function CompareRow({ label, before, after }: { label: string; before: string; after: string }) {
  return (
    <tr>
      <td className="px-4 py-3 typo-body-s text-fg-tertiary">{label}</td>
      <td className="px-4 py-3 text-fg-secondary">{before}</td>
      <td className="px-4 py-3 typo-label-l text-fg-link">{after}</td>
    </tr>
  );
}

/** "14:00" + 150 menit -> "16:30". */
function addMinutes(time: string, minutes: number): string {
  const total = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)) + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}
