"use client";

import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { toast } from "@mestakara/ui/sonner";

import { FormDialog } from "@/components/shared/FormDialog";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { formatDate } from "@/lib/date";

import { unggahAbsensiModule } from "../unggah-absensi.factory";
import type { OvertimeEntryRow } from "../domain/attendance";

interface OvertimeDeleteDialogProps {
  /** Baris yang dihapus. null = dialog tertutup. */
  target: OvertimeEntryRow | null;
  onClose: () => void;
  onSaved: () => void;
}

/**
 * Dialog konfirmasi HAPUS SATU BARIS LEMBUR:
 *
 *   Hapus Lembur — A. Rohman · 8 Oktober 2026, 17:00–18:30
 *                                            [Batal] [Hapus Baris]
 *
 * Lembur tidak menyimpan riwayat perubahan, jadi tidak perlu alasan.
 */
export function OvertimeDeleteDialog(props: OvertimeDeleteDialogProps) {
  if (!props.target) return null;
  return <OvertimeDeleteDialogContent key={props.target.id} {...props} target={props.target} />;
}

function OvertimeDeleteDialogContent({ target, onClose, onSaved }: OvertimeDeleteDialogProps & { target: OvertimeEntryRow }) {
  const { submit, saving, errors, formError } = useFormSubmit<Record<string, string>>({
    onSubmit: async () => {
      const response = await unggahAbsensiModule.overtimeEntries.remove(target.id);
      toast.success(response.message);
      onSaved();
      onClose();
    },
  });

  return (
    <FormDialog
      open
      title={`Hapus Lembur — ${target.employee.name}`}
      description={`${formatDate(target.date)}, ${target.start_time}–${target.end_time}. Baris yang dihapus tidak ikut dihitung di Daftar Upah.`}
      saveLabel={saving ? "Menghapus..." : "Hapus Baris"}
      onSave={() => submit({})}
      onClose={onClose}
    >
      {/* Tanpa isian: penolakan 422 (mis. periode dikunci) ditampilkan di sini juga. */}
      {(formError ?? Object.values(errors)[0]) && (
        <Alert variant="danger">
          <AlertDescription>{formError ?? Object.values(errors)[0]}</AlertDescription>
        </Alert>
      )}
      <p className="typo-body-s text-fg-secondary">Yakin menghapus baris lembur ini?</p>
    </FormDialog>
  );
}
