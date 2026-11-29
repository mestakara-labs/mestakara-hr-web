"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Pencil, TriangleAlert } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { Textarea } from "@mestakara/ui/textarea";

import { InfoPanel, InfoRow } from "@/components/shared/InfoPanel";
import { LocationMap } from "@/components/shared/map";
import { formatDateTime } from "@/lib/date";
import { moodText } from "@/features/mood";

import type { FlaggedAttendance } from "../domain/flagged-attendance";
import {
  canMarkReviewed,
  EVENT_TYPE_LABEL,
  FLAG_TONE,
  flagLabel,
  formatDelay,
  reviewStatusOption,
} from "../domain/flagged-attendance-rules";

/** Alamat Unggah Absensi untuk Koreksi Manual (Daftar Hadir). */
export const CORRECTION_URL = "/dashboard/unggah-absensi";

/**
 * Panel samping DETAIL ABSEN BERTANDA (desain figcraft "Detail Absen Bertanda"):
 *
 *   [Di luar area] [Offline] [Perlu Ditinjau]
 *   ┌ peta: lingkaran lokasi + titik absen ┐
 *   Jenis | Shift | Jam kejadian | Diterima server | Koordinat | Akurasi | Jarak efektif | Perangkat | Integritas | Mood
 *   Catatan Tinjauan [.....]
 *                                   [Koreksi Manual] [Tandai Sudah Ditinjau]
 */
export function FlaggedAttendanceSheet({
  row,
  onClose,
  onDecide,
}: {
  row: FlaggedAttendance | null;
  onClose: () => void;
  /** review = Tandai Sudah Ditinjau; correct = Arahkan Koreksi */
  onDecide: (row: FlaggedAttendance, note: string, decision: "review" | "correct") => Promise<void>;
}) {
  return (
    <Sheet open={row !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-xl">
        {row && <SheetBody key={row.id} row={row} onDecide={onDecide} />}
      </SheetContent>
    </Sheet>
  );
}

function SheetBody({
  row,
  onDecide,
}: {
  row: FlaggedAttendance;
  onDecide: (row: FlaggedAttendance, note: string, decision: "review" | "correct") => Promise<void>;
}) {
  const [note, setNote] = useState(row.review.note ?? "");
  const [saving, setSaving] = useState(false);
  const status = reviewStatusOption(row.review.status);
  const { location } = row;
  const hasArea = location.latitude !== null && location.longitude !== null && location.radius_m !== null;

  async function decide(decision: "review" | "correct") {
    setSaving(true);
    try {
      await onDecide(row, note.trim(), decision);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle>Detail Absen Bertanda</SheetTitle>
        <SheetDescription>
          {[row.employee.name, row.employee.nik && `NIK ${row.employee.nik}`, row.work_group?.name].filter(Boolean).join(" · ")}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-4">
        <div className="flex flex-wrap gap-1.5">
          {row.flags.map((flag) => (
            <Badge key={flag} variant={FLAG_TONE[flag]} dot={false}>
              {flagLabel(flag)}
            </Badge>
          ))}
          <Badge variant={status.tone}>{status.label}</Badge>
        </div>

        <LocationMap
          className="h-56"
          circles={
            hasArea
              ? [
                  {
                    id: "area",
                    latitude: location.latitude!,
                    longitude: location.longitude!,
                    radius_m: location.radius_m!,
                    label: `${location.name ?? "Lokasi"} · ${location.radius_m} m`,
                  },
                ]
              : []
          }
          pins={[
            {
              id: "event",
              latitude: location.event_latitude,
              longitude: location.event_longitude,
              tone: row.flags.includes("outside_area") ? "danger" : "info",
            },
          ]}
          ariaLabel="Peta posisi absen dibanding lokasi absen regu"
        />

        <InfoPanel>
          <InfoRow label="Jenis">Absen {EVENT_TYPE_LABEL[row.event_type]}</InfoRow>
          <InfoRow label="Shift">{row.shift ? `${row.shift.name} ${row.shift.start}–${row.shift.end}` : null}</InfoRow>
          <InfoRow label="Jam kejadian">
            {formatDateTime(row.occurred_at)} ({row.time_source === "device" ? "jam HP" : "waktu server"})
          </InfoRow>
          <InfoRow label="Diterima server">
            {formatDateTime(row.received_at)} · jeda {formatDelay(row.sync_delay_minutes)}
          </InfoRow>
          <InfoRow label="Koordinat">
            <span className="tabular-nums">
              {location.event_latitude.toFixed(5)}, {location.event_longitude.toFixed(5)}
            </span>
          </InfoRow>
          {location.accuracy_m !== null && <InfoRow label="Akurasi GPS">{location.accuracy_m} m</InfoRow>}
          {location.effective_distance_m !== null && (
            <InfoRow label="Jarak efektif">
              {location.effective_distance_m} m ({location.distance_m} − {location.accuracy_m}){" "}
              {row.flags.includes("outside_area") ? `> radius ${location.radius_m} m` : `≤ radius ${location.radius_m} m`}
            </InfoRow>
          )}
          {row.recorded_by && <InfoRow label="Dicatat oleh">{row.recorded_by.name} (atasan)</InfoRow>}
          <InfoRow label="Perangkat">{row.device_name}</InfoRow>
          <InfoRow label="Integritas">
            {row.integrity
              ? row.integrity.rooted || row.integrity.emulator || row.integrity.mocked_location
                ? "Bermasalah"
                : "OK · tidak root · lokasi asli"
              : null}
          </InfoRow>
          <InfoRow label="Mood">{row.mood ? `${moodText(row.mood)} (isi curhat hanya di Mood & Curhat)` : null}</InfoRow>
        </InfoPanel>

        {row.field_duty && (
          <InfoPanel title="Keterangan Dinas Luar">
            <InfoRow label="Tujuan">{row.field_duty.destination}</InfoRow>
            <InfoRow label="Agenda">{row.field_duty.agenda}</InfoRow>
            <InfoRow label="Pihak ditemui">{row.field_duty.party}</InfoRow>
            <InfoRow label="Estimasi selesai">{row.field_duty.estimated_end}</InfoRow>
            <InfoRow label="No. surat tugas">{row.field_duty.letter_number}</InfoRow>
          </InfoPanel>
        )}

        {row.review.reviewed_by && (
          <p className="typo-body-s text-fg-tertiary">
            Ditinjau {row.review.reviewed_by}
            {row.review.reviewed_at && ` · ${formatDateTime(row.review.reviewed_at)}`}
          </p>
        )}

        <div className="flex flex-col gap-1.5">
          <label htmlFor="review-note" className="typo-label-m text-fg-primary">
            Catatan Tinjauan
          </label>
          <Textarea
            id="review-note"
            rows={3}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            disabled={saving || !canMarkReviewed(row)}
            placeholder="Cth. Sedang petik di Blok Teh 14 sesuai arahan mandor."
          />
        </div>

        <Alert variant="info">
          <AlertDescription>
            Untuk mengubah jam atau kode kehadiran, gunakan Koreksi Manual (Unggah Absensi → Daftar Hadir). Data asli absen tetap
            tersimpan.
          </AlertDescription>
        </Alert>
      </div>

      <SheetFooter className="flex-row flex-wrap justify-end gap-2">
        <Button variant="outline" asChild>
          <Link href={CORRECTION_URL}>
            <Pencil />
            Koreksi Manual
          </Link>
        </Button>
        {canMarkReviewed(row) && (
          <>
            <Button variant="outline" onClick={() => decide("correct")} disabled={saving}>
              <TriangleAlert />
              Arahkan Koreksi
            </Button>
            <Button onClick={() => decide("review")} disabled={saving}>
              <Check />
              {saving ? "Menyimpan..." : "Tandai Sudah Ditinjau"}
            </Button>
          </>
        )}
      </SheetFooter>
    </>
  );
}
