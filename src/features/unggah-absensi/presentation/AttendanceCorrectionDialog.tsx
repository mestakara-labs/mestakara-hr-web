"use client";

import { useState } from "react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { toast } from "@mestakara/ui/sonner";

import { FormDialog } from "@/components/shared/FormDialog";
import { SelectField } from "@/components/shared/FormFields";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { describeReferences, SOURCE_LABELS, type AttendanceCodeInfo } from "../domain/attendance-rules";
import { formatDate, formatDayName } from "@/lib/date";

import { unggahAbsensiModule } from "../unggah-absensi.factory";
import type { AttendanceCorrectionPayload, AttendanceDayDetail } from "../domain/attendance";

/** Tanggal yang dikoreksi. */
export interface CorrectionTarget {
  employeeId: string;
  employeeName: string;
  day: AttendanceDayDetail;
}

interface AttendanceCorrectionDialogProps {
  /** null = dialog tertutup */
  target: CorrectionTarget | null;
  /** Kode yang boleh dipilih (karyawan Daily Worker: tanpa DW) */
  codes: AttendanceCodeInfo[];
  onClose: () => void;
  onSaved: () => void;
}

/** Isian dialog: kode "" = kosongkan (tidak masuk). */
interface CorrectionFormValues {
  status_code: string;
}

/**
 * Dialog KOREKSI MANUAL kode satu tanggal:
 *
 *   ┌ Koreksi Absensi — Asep · Senin, 5 Oktober 2026 ─────────── × ┐
 *   │ Kode sekarang: K (dari Excel)                                 │
 *   │ Kode Baru [S — Sakit ▾]      (pilihan kosong = tidak masuk)   │
 *   │                                           [Batal] [Simpan]    │
 *   └───────────────────────────────────────────────────────────────┘
 *
 * Yang berlaku data TERAKHIR dari metode apa pun: koreksi ini mengganti isi sekarang, dan bisa diganti lagi oleh
 * unggahan, finger print, atau aplikasi mobile berikutnya (data yang diganti disimpan sebagai referensi).
 * Tanpa riwayat: yang tersimpan hanya penyimpan terakhir dan waktunya.
 */
export function AttendanceCorrectionDialog(props: AttendanceCorrectionDialogProps) {
  if (!props.target) return null;
  // `key` = isian diisi ulang setiap kali dibuka untuk tanggal lain.
  return <CorrectionDialogContent key={props.target.day.date} {...props} target={props.target} />;
}

function CorrectionDialogContent({
  target,
  codes,
  onClose,
  onSaved,
}: AttendanceCorrectionDialogProps & { target: CorrectionTarget }) {
  const { day } = target;
  const [values, setValues] = useState<CorrectionFormValues>({ status_code: day.status_code ?? "" });

  const { submit, clearError, saving, errors, formError } = useFormSubmit<CorrectionFormValues & { period?: string }>({
    validate: (form) => ({
      status_code: form.status_code === (day.status_code ?? "") ? "Pilih kode yang berbeda dari kode sekarang" : undefined,
    }),
    onSubmit: async (form) => {
      const payload: AttendanceCorrectionPayload = {
        date: day.date,
        status_code: form.status_code || null,
      };
      await unggahAbsensiModule.employeeAttendance.correct(target.employeeId, payload);

      toast.success(`Absensi ${target.employeeName} tanggal ${formatDate(day.date)} berhasil dikoreksi`);
      onSaved();
      onClose();
    },
  });

  /** Ubah satu isian, sekaligus hapus pesan error isian itu. */
  function changeValue(key: keyof CorrectionFormValues, value: string) {
    setValues((previous) => ({ ...previous, [key]: value }));
    clearError(key);
  }

  const currentText = day.status_code
    ? `${day.status_code}${day.source ? ` (dari ${SOURCE_LABELS[day.source]})` : ""}`
    : "kosong (tidak masuk)";
  const references = describeReferences(day.references);

  return (
    <FormDialog
      open
      title={`Koreksi Absensi — ${target.employeeName}`}
      description={`${formatDayName(day.date)}, ${formatDate(day.date)}. Kode sekarang: ${currentText}.`}
      saveLabel={saving ? "Menyimpan..." : "Simpan Koreksi"}
      onSave={() => submit(values)}
      onClose={onClose}
    >
      {/* "period" = penolakan tanpa isian sendiri (mis. periode upah sudah dikunci). */}
      {(formError ?? errors.period) && (
        <Alert variant="danger">
          <AlertDescription>{formError ?? errors.period}</AlertDescription>
        </Alert>
      )}

      {references && (
        <p className="typo-body-s text-fg-secondary">
          Referensi (data lama yang diganti): {references}
        </p>
      )}

      <SelectField
        id="status_code"
        label="Kode Baru"
        options={codes.map(({ code, label }) => ({ value: code, label: `${code} — ${label}` }))}
        emptyLabel="Kosong (tidak masuk)"
        value={values.status_code}
        onChange={(value) => changeValue("status_code", value)}
        error={errors.status_code}
        disabled={saving}
        note="hanya K yang dibayar. Yang berlaku data terakhir: koreksi ini bisa diganti lagi oleh unggahan, finger print, atau aplikasi mobile berikutnya."
      />
    </FormDialog>
  );
}
