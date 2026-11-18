"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";
import { toast } from "@mestakara/ui/sonner";
import { cn } from "cn";

import { TextAreaField } from "@/components/shared/FormFields";
import { RequiredMark } from "@/components/shared/RequiredMark";
import { useFormSubmit } from "@/hooks/useFormSubmit";

import { REJECT_REASONS, type RejectPayload, type SelfServiceRequestDetail } from "../domain/self-service-request";
import { pengajuanModule } from "../pengajuan.factory";

/** Kalimat dampak verifikasi per jenis pengajuan. */
function verifyEffect(request: SelfServiceRequestDetail): string {
  switch (request.type) {
    case "leave":
    case "permit":
      return "Setelah diverifikasi, server mengisi kehadiran pada tanggal pengajuan dengan kode jenis izin/cuti dan menambah akumulasi izin & cuti tahun ini. Karyawan menerima notifikasi.";
    case "overtime":
      return "Setelah diverifikasi, lembur masuk ke Unggah Absensi → tab Lembur Reguler pada periode berjalan. Karyawan menerima notifikasi.";
    default:
      return "Setelah diverifikasi, absen dinas luar ditandai valid dan masuk ke rekap kehadiran. Karyawan menerima notifikasi.";
  }
}

/** Dialog VERIFIKASI & SETUJUI dengan catatan opsional untuk karyawan. */
export function VerifyDialog({
  request,
  onClose,
  onDone,
}: {
  request: SelfServiceRequestDetail;
  onClose: () => void;
  onDone: () => void;
}) {
  const [values, setValues] = useState({ note: "" });
  const { submit, saving, formError } = useFormSubmit<{ note: string }>({
    onSubmit: async (form) => {
      await pengajuanModule.repository.verify(request.id, form.note.trim());
      toast.success("Pengajuan diverifikasi");
      onDone();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Verifikasi pengajuan?</DialogTitle>
          <DialogDescription>
            {request.summary} · {request.employee.name}
          </DialogDescription>
        </DialogHeader>
        <form
          id="verify-request"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(values);
          }}
        >
          {formError && (
            <Alert variant="danger">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <Alert variant="success">
            <AlertDescription>{verifyEffect(request)}</AlertDescription>
          </Alert>
          <TextAreaField
            id="verify-note"
            label="Catatan (opsional)"
            value={values.note}
            onChange={(note) => setValues({ note })}
            disabled={saving}
            placeholder="Cth. Selamat menghadiri acara keluarga."
          />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="verify-request" disabled={saving}>
            <Check />
            {saving ? "Memverifikasi..." : "Verifikasi & Setujui"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Dialog TOLAK PENGAJUAN: alasan wajib (pilihan cepat + penjelasan), catatan untuk karyawan opsional. */
export function RejectDialog({
  request,
  onClose,
  onDone,
}: {
  request: SelfServiceRequestDetail;
  onClose: () => void;
  onDone: () => void;
}) {
  const [values, setValues] = useState<RejectPayload>({ reason_code: "", reason: "", note_for_employee: "" });
  const { submit, saving, errors, formError } = useFormSubmit<RejectPayload>({
    validate: (form) => ({
      reason_code: form.reason_code ? undefined : "Pilih alasan penolakan",
      reason: form.reason.trim() ? undefined : "Tulis penjelasan alasan penolakan",
    }),
    onSubmit: async (form) => {
      await pengajuanModule.repository.reject(request.id, { ...form, reason: form.reason.trim(), note_for_employee: form.note_for_employee.trim() });
      toast.success("Pengajuan ditolak");
      onDone();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tolak Pengajuan?</DialogTitle>
          <DialogDescription>
            {request.summary} · {request.employee.name}
          </DialogDescription>
        </DialogHeader>
        <form
          id="reject-request"
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit(values);
          }}
        >
          {formError && (
            <Alert variant="danger">
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 typo-label-m text-fg-primary">
              Alasan penolakan <RequiredMark />
            </legend>
            <div className="flex flex-wrap gap-2">
              {REJECT_REASONS.map((reason) => (
                <button
                  key={reason.value}
                  type="button"
                  aria-pressed={values.reason_code === reason.value}
                  disabled={saving}
                  onClick={() =>
                    setValues((previous) => ({
                      ...previous,
                      reason_code: reason.value,
                      reason: previous.reason || (reason.value === "other" ? "" : reason.label),
                    }))
                  }
                  className={cn(
                    "rounded-full border px-3 py-1 typo-label-m",
                    values.reason_code === reason.value ? "border-brand bg-brand-subtle text-fg-brand" : "border-border text-fg-secondary hover:bg-subtle",
                  )}
                >
                  {reason.label}
                </button>
              ))}
            </div>
            {errors.reason_code && <p className="typo-body-s text-fg-danger">{errors.reason_code}</p>}
          </fieldset>
          <TextAreaField
            id="reject-reason"
            label="Penjelasan"
            required
            value={values.reason}
            onChange={(reason) => setValues({ ...values, reason })}
            error={errors.reason}
            disabled={saving}
            placeholder="Cth. Pada 13 Nov kekuatan regu hanya 3 dari 6 orang."
          />
          <TextAreaField
            id="reject-note"
            label="Catatan untuk karyawan"
            value={values.note_for_employee}
            onChange={(note_for_employee) => setValues({ ...values, note_for_employee })}
            disabled={saving}
            placeholder="Opsional. Ditampilkan di aplikasi karyawan."
          />
          <Alert variant="default">
            <AlertDescription>Keputusan dicatat (siapa, kapan, alasan) dan dikirim sebagai notifikasi ke karyawan dan atasannya.</AlertDescription>
          </Alert>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="reject-request" variant="destructive" disabled={saving}>
            <X />
            {saving ? "Menyimpan..." : "Tolak Pengajuan"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
