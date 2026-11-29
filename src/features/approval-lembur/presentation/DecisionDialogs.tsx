"use client";

import { useState } from "react";
import { CheckCheck, FileText, ListChecks, X } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { NativeSelect, NativeSelectOption } from "@mestakara/ui/native-select";
import { Spinner } from "@mestakara/ui/spinner";
import { Textarea } from "@mestakara/ui/textarea";

import { BulkConfirmDialog } from "@/components/shared/BulkConfirmDialog";
import { RequiredMark } from "@/components/shared/RequiredMark";
import { showBulkResult } from "@/lib/bulk-result";
import { MONTH_NAMES } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import type { OvertimeRequest } from "../domain/overtime-request";
import { hoursLabel, REJECT_REASON_OPTIONS, rupiahLabel, timeRangeLabel } from "../domain/overtime-request-rules";
import { approvalLemburModule } from "../approval-lembur.factory";

const shortDay = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });

/** Bulan Daftar Upah tempat lembur masuk (periode berjalan). */
function payrollMonthLabel(): string {
  const now = new Date();
  return `${MONTH_NAMES[now.getMonth()]} ${now.getFullYear()}`;
}

/** Pesan galat dari server untuk toast. */
const errorMessage = (error: unknown) => (error instanceof ApiError ? error.message : "Terjadi kesalahan. Silakan coba lagi.");

interface ApproveOvertimeDialogProps {
  /** Lembur yang akan disetujui sesuai jam diajukan; kosong = tertutup */
  items: OvertimeRequest[];
  /** Biaya lembur disetujui periode ini SEBELUM aksi (dari ringkasan); null = tidak ditampilkan */
  approvedCostBefore: number | null;
  onClose: () => void;
  /** Setelah selesai (sebagian boleh gagal) */
  onDone: () => void;
}

/**
 * DIALOG "SETUJUI N LEMBUR TERPILIH?" (desain v2), juga dipakai tombol Setujui satu baris:
 *
 *   [2 Lembur] [5 jam Total Jam] [Rp123.500 Total Biaya]
 *   Asep Kurnia  Sen 9 Nov · 14.00–16.00 · 2 jam                Rp48.000
 *   📄 Biaya lembur disetujui periode ini bertambah dari Rp1.134.000 menjadi Rp1.257.500 dan masuk Daftar Upah November 2026.
 *   ☑ Saya sudah memeriksa jam lembur dan bukti absennya
 *
 * Disetujui sesuai jam diajukan (POST /approve-bulk); hasil per lembur ditampilkan lewat toast.
 */
export function ApproveOvertimeDialog({ items, approvedCostBefore, onClose, onDone }: ApproveOvertimeDialogProps) {
  const [busy, setBusy] = useState(false);
  const minutes = items.reduce((sum, item) => sum + item.requested.duration_minutes, 0);
  const costKnown = items.every((item) => item.requested_cost != null);
  const cost = items.reduce((sum, item) => sum + (item.requested_cost ?? 0), 0);
  const month = payrollMonthLabel();

  async function approve() {
    setBusy(true);
    const nameOf = (id: string) => items.find((item) => item.id === id)?.employee.name ?? id;
    try {
      const result = await approvalLemburModule.repository.approveBulk(items.map((item) => item.id));
      showBulkResult({
        succeeded: result.approved.length,
        failed: result.failed.map((item) => ({ id: item.id, label: nameOf(item.id), message: item.message })),
        noun: "lembur",
        verb: "disetujui",
      });
      onDone();
      onClose();
    } catch (error) {
      showBulkResult({ succeeded: 0, failed: [{ id: "-", label: "Server", message: errorMessage(error) }], noun: "lembur", verb: "disetujui" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <BulkConfirmDialog
      open={items.length > 0}
      onClose={onClose}
      busy={busy}
      icon={ListChecks}
      title={items.length === 1 ? `Setujui lembur ${items[0].employee.name}?` : `Setujui ${items.length} lembur terpilih?`}
      description={`Periksa jam dan biaya sebelum lembur masuk Daftar Upah ${month}.`}
      stats={[
        { value: items.length, label: "Lembur" },
        { value: hoursLabel(minutes), label: "Total Jam" },
        { value: costKnown ? rupiahLabel(cost) : "-", label: "Total Biaya" },
      ]}
      details={
        <ul className="divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 px-3 py-2.5">
              <div>
                <p className="typo-body-m text-fg-link">{item.employee.name}</p>
                <p className="typo-body-s text-fg-tertiary">
                  {shortDay(item.date)} · {timeRangeLabel(item.requested)} · {hoursLabel(item.requested.duration_minutes)}
                </p>
              </div>
              <span className="typo-label-m text-fg-heading">{rupiahLabel(item.requested_cost)}</span>
            </li>
          ))}
        </ul>
      }
      impactTitle="Dampak setelah disetujui"
      impacts={[
        {
          icon: FileText,
          text:
            approvedCostBefore != null && costKnown
              ? `Biaya lembur disetujui periode ini bertambah dari ${rupiahLabel(approvedCostBefore)} menjadi ${rupiahLabel(approvedCostBefore + cost)} dan masuk Daftar Upah ${month}.`
              : `Lembur masuk Daftar Upah ${month} sesuai jam yang diajukan.`,
        },
      ]}
      checkLabel="Saya sudah memeriksa jam lembur dan bukti absennya"
      confirmLabel={items.length === 1 ? "Setujui Lembur" : `Setujui ${items.length} Lembur`}
      confirmIcon={CheckCheck}
      onConfirm={approve}
    />
  );
}

interface RejectOvertimeDialogProps {
  /** Lembur yang ditolak (satu atau banyak); kosong = tertutup */
  items: OvertimeRequest[];
  onClose: () => void;
  onDone: () => void;
}

/**
 * DIALOG TOLAK LEMBUR (satu atau massal): alasan berkode + penjelasan (wajib) + catatan untuk karyawan.
 * Satu lembur -> POST /{id}/reject; banyak -> POST /reject-bulk (hasil per lembur lewat toast).
 */
export function RejectOvertimeDialog({ items, onClose, onDone }: RejectOvertimeDialogProps) {
  return (
    <Dialog open={items.length > 0} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">{items.length > 0 && <RejectBody key={items.map((item) => item.id).join()} items={items} onClose={onClose} onDone={onDone} />}</DialogContent>
    </Dialog>
  );
}

function RejectBody({ items, onClose, onDone }: RejectOvertimeDialogProps) {
  const [reasonCode, setReasonCode] = useState("");
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ reason_code?: string; reason?: string }>({});
  const [busy, setBusy] = useState(false);
  const single = items.length === 1 ? items[0] : null;

  async function submit() {
    const nextErrors = {
      reason_code: reasonCode ? undefined : "Pilih alasan penolakan",
      reason: reason.trim() ? undefined : "Alasan penolakan wajib diisi",
    };
    setErrors(nextErrors);
    if (nextErrors.reason_code || nextErrors.reason) return;
    const payload = { reason_code: reasonCode, reason: reason.trim(), note_for_employee: note.trim() || undefined };
    setBusy(true);
    try {
      if (single) {
        await approvalLemburModule.repository.reject(single.id, payload);
        showBulkResult({ succeeded: 1, failed: [], noun: "lembur", verb: "ditolak" });
      } else {
        const result = await approvalLemburModule.repository.rejectBulk(
          items.map((item) => item.id),
          payload,
        );
        const nameOf = (id: string) => items.find((item) => item.id === id)?.employee.name ?? id;
        showBulkResult({
          succeeded: result.rejected.length,
          failed: result.failed.map((item) => ({ id: item.id, label: nameOf(item.id), message: item.message })),
          noun: "lembur",
          verb: "ditolak",
        });
      }
      onDone();
      onClose();
    } catch (error) {
      showBulkResult({ succeeded: 0, failed: [{ id: "-", label: single?.employee.name ?? "Server", message: errorMessage(error) }], noun: "lembur", verb: "ditolak" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{single ? "Tolak lembur ini?" : `Tolak ${items.length} lembur terpilih?`}</DialogTitle>
        <DialogDescription>
          {single
            ? `${single.employee.name} · ${shortDay(single.date)} · ${timeRangeLabel(single.requested)} (${hoursLabel(single.requested.duration_minutes)}).`
            : `${items.length} lembur, ${hoursLabel(items.reduce((sum, item) => sum + item.requested.duration_minutes, 0))}.`}{" "}
          Karyawan menerima notifikasi beserta alasannya; penolakan tercatat di Log Audit.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <Field data-invalid={Boolean(errors.reason_code)}>
          <FieldLabel htmlFor="reject_code">
            Alasan Penolakan <RequiredMark />
          </FieldLabel>
          <NativeSelect id="reject_code" value={reasonCode} onChange={(event) => setReasonCode(event.target.value)} aria-invalid={Boolean(errors.reason_code)}>
            <NativeSelectOption value="">Pilih alasan...</NativeSelectOption>
            {REJECT_REASON_OPTIONS.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errors.reason_code && <p className="typo-body-s text-fg-danger">{errors.reason_code}</p>}
        </Field>
        <Field data-invalid={Boolean(errors.reason)}>
          <FieldLabel htmlFor="reject_reason">
            Penjelasan <RequiredMark />
          </FieldLabel>
          <Textarea id="reject_reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} maxLength={1000} placeholder="Cth. Pekerjaan bisa diselesaikan besok pagi." />
          {errors.reason && <p className="typo-body-s text-fg-danger">{errors.reason}</p>}
        </Field>
        <Field>
          <FieldLabel htmlFor="reject_note">Catatan untuk Karyawan</FieldLabel>
          <Textarea id="reject_note" value={note} onChange={(event) => setNote(event.target.value)} rows={2} maxLength={1000} placeholder="Opsional." />
        </Field>
      </div>
      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={busy}>
          Batal
        </Button>
        <Button variant="destructive" onClick={submit} disabled={busy}>
          {busy ? <Spinner /> : <X />}
          {single ? "Tolak Lembur" : `Tolak ${items.length} Lembur`}
        </Button>
      </DialogFooter>
    </>
  );
}
