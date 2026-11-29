"use client";

import { useState } from "react";
import { Ban, Paperclip } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";
import { Textarea } from "@mestakara/ui/textarea";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { PageError, PageLoading } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import { CLOCK_TYPE_OPTIONS, reasonError } from "../../domain/manual-attendance-rules";
import { rekapHadirModule } from "../../rekap-hadir.factory";
import { shiftLabel } from "./ManualFormParts";

interface ManualAttendanceSheetProps {
  /** Id absen manual yang dibuka; null = tertutup */
  manualId: string | null;
  /** Boleh membatalkan (absen-manual.kelola) */
  canCancel: boolean;
  onClose: () => void;
  /** Dipanggil setelah dibatalkan (tabel & ringkasan dimuat ulang) */
  onCancelled: () => void;
}

/**
 * SHEET "DETAIL ABSEN MANUAL" (desain v2) + dialog "Batalkan absen manual?":
 *
 *   Detail Absen Manual                         [Manual] [Dibatalkan?]
 *   Siti Rahmawati · Sel, 3 Nov 2026
 *   Jenis, Masuk, Pulang, Shift, Lokasi, Alasan, Catatan, Lampiran, Dicatat oleh, (Dibatalkan oleh + alasan)
 *   [⊘ Batalkan Absen Manual]
 *
 * Membatalkan menghitung ulang kehadiran hari itu dari absen aplikasi (bila ada). Alasan pembatalan wajib 5–500 karakter.
 */
export function ManualAttendanceSheet({ manualId, canCancel, onClose, onCancelled }: ManualAttendanceSheetProps) {
  return (
    <Sheet open={manualId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-md">
        {manualId && <SheetBody key={manualId} manualId={manualId} canCancel={canCancel} onCancelled={onCancelled} />}
      </SheetContent>
    </Sheet>
  );
}

function SheetBody({ manualId, canCancel, onCancelled }: { manualId: string; canCancel: boolean; onCancelled: () => void }) {
  const { data, loading, error, reload } = useLoad(() => rekapHadirModule.manualRepository.get(manualId), [manualId]);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (loading) return <PageLoading label="Memuat absen manual..." />;
  if (error || !data) return <PageError message={error ?? "Absen manual tidak ditemukan."} />;

  const cancelled = data.cancelled_at !== null;

  return (
    <div className="flex flex-col gap-5 p-4">
      <SheetHeader className="p-0">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle>Detail Absen Manual</SheetTitle>
          <Badge variant="premium" dot={false}>
            Manual
          </Badge>
          {cancelled && <Badge variant="neutral">Dibatalkan</Badge>}
        </div>
        <SheetDescription>
          {data.employee.name} · {formatDate(data.date)}
        </SheetDescription>
      </SheetHeader>

      <InfoPanel>
        <InfoRow label="Jenis Absen">{CLOCK_TYPE_OPTIONS.find((option) => option.value === data.clock_type)?.label}</InfoRow>
        <InfoRow label="Masuk">{data.clock_in?.replace(":", ".")}</InfoRow>
        <InfoRow label="Pulang">{data.clock_out?.replace(":", ".")}</InfoRow>
        <InfoRow label="Jadwal">{shiftLabel(data.shift)}</InfoRow>
        <InfoRow label="Lokasi">
          {data.location_name}
          {data.location_mode === "field_duty" && <span className="typo-body-s text-fg-tertiary"> (dinas luar)</span>}
        </InfoRow>
        <InfoRow label="Alasan">{data.reason}</InfoRow>
        <InfoRow label="Catatan">{data.note}</InfoRow>
        <InfoRow label="Lampiran">
          {data.attachment ? (
            <a href={data.attachment.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-fg-link hover:underline">
              <Paperclip className="size-3.5" />
              {data.attachment.name}
            </a>
          ) : null}
        </InfoRow>
        <InfoRow label="Dicatat oleh">
          {data.created_by ? `${data.created_by.name}${data.created_at ? ` · ${formatDateTime(data.created_at)}` : ""}` : null}
        </InfoRow>
        {cancelled && (
          <>
            <InfoRow label="Dibatalkan oleh">
              {data.cancelled_by?.name}
              {data.cancelled_at ? ` · ${formatDateTime(data.cancelled_at)}` : ""}
            </InfoRow>
            <InfoRow label="Alasan Pembatalan">{data.cancel_reason}</InfoRow>
          </>
        )}
      </InfoPanel>

      {canCancel && !cancelled && (
        <Button variant="outline" className="text-fg-danger" onClick={() => setCancelOpen(true)}>
          <Ban />
          Batalkan Absen Manual
        </Button>
      )}

      <CancelDialog
        open={cancelOpen}
        title={`${data.employee.name} · ${formatDate(data.date)}`}
        onClose={() => setCancelOpen(false)}
        onConfirm={async (reason) => {
          await rekapHadirModule.manualRepository.cancel(manualId, reason);
          toast.success("Absen manual dibatalkan", { description: "Kehadiran hari itu dihitung ulang dari absen aplikasi (bila ada)." });
          setCancelOpen(false);
          reload();
          onCancelled();
        }}
      />
    </div>
  );
}

/** Dialog "Batalkan absen manual?" dengan alasan wajib. */
function CancelDialog({
  open,
  title,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  onConfirm: (reason: string) => Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    const error = reasonError(reason);
    setMessage(error?.replace("Alasan", "Alasan pembatalan"));
    if (error) return;
    setBusy(true);
    try {
      await onConfirm(reason);
      setReason("");
    } catch (caught) {
      setMessage(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Batalkan absen manual?</DialogTitle>
          <DialogDescription>
            {title}. Kehadiran hari itu dihitung ulang dari absen aplikasi (bila ada). Pembatalan tercatat di Log Audit.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="cancel_reason" className="typo-label-m text-fg-heading">
            Alasan Pembatalan <span className="text-fg-danger">*</span>
          </label>
          <Textarea id="cancel_reason" value={reason} onChange={(event) => setReason(event.target.value)} rows={3} disabled={busy} placeholder="Cth. Salah karyawan, seharusnya Asep Kurnia." />
          {message && <p className="typo-body-s text-fg-danger">{message}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Tidak
          </Button>
          <Button variant="destructive" onClick={confirm} disabled={busy}>
            {busy ? <Spinner /> : <Ban />}
            Ya, Batalkan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
