"use client";

import { useState } from "react";
import { Save, VenetianMask } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@mestakara/ui/sheet";
import { toast } from "@mestakara/ui/sonner";

import { PageError, PageLoading } from "@/components/shared/PageState";
import { SelectField, TextAreaField } from "@/components/shared/FormFields";
import { useLoad } from "@/hooks/useLoad";
import { formatDate, formatDateTime } from "@/lib/date";
import { ApiError } from "@/lib/http-client";

import { NOTE_STATUS_OPTIONS, noteStatusOption, type NoteStatus } from "../domain/mood-rules";
import type { WellbeingNoteDetail } from "../domain/wellbeing";
import { moodModule } from "../mood.factory";
import { MoodBadge } from "./MoodCharts";

const ACCESS_ACTION_LABEL = { opened: "Dibuka", status_changed: "Status diubah", note_changed: "Catatan diubah" } as const;

/**
 * Panel samping CURHAT (desain figcraft "Curhat Anonim"): isi curhat, status tindak lanjut,
 * penanggung jawab, catatan internal, dan log akses. Membuka panel ini dicatat server.
 */
export function NoteSheet({
  noteId,
  owners,
  onClose,
  onSaved,
}: {
  noteId: string | null;
  /** Pilihan penanggung jawab (akun Admin SDM) */
  owners: { value: string; label: string }[];
  onClose: () => void;
  onSaved: () => void;
}) {
  return (
    <Sheet open={noteId !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-lg">
        {noteId && <NoteBody key={noteId} noteId={noteId} owners={owners} onSaved={onSaved} />}
      </SheetContent>
    </Sheet>
  );
}

function NoteBody({ noteId, owners, onSaved }: { noteId: string; owners: { value: string; label: string }[]; onSaved: () => void }) {
  const { data: note, loading, error, reload } = useLoad(() => moodModule.repository.getNote(noteId), [noteId]);

  if (loading) return <PageLoading label="Memuat curhat..." />;
  if (error || !note) return <PageError message={error ?? "Curhat tidak ditemukan."} />;

  return (
    <NoteForm
      note={note}
      owners={owners}
      onSaved={() => {
        reload();
        onSaved();
      }}
    />
  );
}

function NoteForm({ note, owners, onSaved }: { note: WellbeingNoteDetail; owners: { value: string; label: string }[]; onSaved: () => void }) {
  const [status, setStatus] = useState<NoteStatus>(note.status === "new" ? "read" : note.status);
  const [ownerId, setOwnerId] = useState(note.follow_up_owner?.id ?? "");
  const [followUp, setFollowUp] = useState(note.follow_up_note ?? "");
  const [saving, setSaving] = useState(false);
  const statusOption = noteStatusOption(note.status);

  async function save() {
    setSaving(true);
    try {
      await moodModule.repository.updateNote(note.id, {
        status,
        follow_up_owner_id: ownerId || null,
        follow_up_note: followUp.trim(),
      });
      toast.success("Tindak lanjut curhat disimpan");
      onSaved();
    } catch (caught) {
      toast.error(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  const received = note.received.time
    ? `${formatDate(note.received.date)} ${note.received.time}`
    : `${formatDate(note.received.date)} (${note.received.part_of_day})`;

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-center gap-2">
          {note.is_anonymous && <VenetianMask className="size-5 text-fg-secondary" />}
          {note.is_anonymous ? "Curhat Anonim" : `Curhat ${note.employee?.name ?? ""}`}
        </SheetTitle>
        <SheetDescription>
          Diterima {received} · absen {note.event_type === "clock_in" ? "masuk" : "pulang"}
          {note.sub_unit_name && ` · ${note.sub_unit_name}`}
          {!note.is_anonymous && note.employee?.work_group_name && ` · ${note.employee.work_group_name}`}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-4">
        <div className="flex flex-wrap gap-2">
          <MoodBadge mood={note.mood} />
          {note.tags.map((tag) => (
            <Badge key={tag} variant="neutral" dot={false}>
              {tag}
            </Badge>
          ))}
          <Badge variant={statusOption.tone}>{statusOption.label}</Badge>
        </div>

        <blockquote className="rounded-xl bg-subtle p-4 typo-body-m whitespace-pre-wrap text-fg-primary">
          {note.text ? `“${note.text}”` : <span className="text-fg-tertiary">(hanya tag, tanpa tulisan)</span>}
          <span className="mt-2 block typo-label-s text-fg-tertiary">{note.text.length} / 500 karakter</span>
        </blockquote>

        {note.is_anonymous && (
          <Alert variant="default">
            <AlertDescription>
              Curhat anonim tidak bisa ditelusuri ke pengirim. Tindak lanjut dilakukan di tingkat regu / sub unit, bukan perorangan.
            </AlertDescription>
          </Alert>
        )}
        {note.due_at && note.status === "needs_follow_up" && (
          <Alert variant="warning">
            <AlertDescription>Batas tindak lanjut: {formatDateTime(note.due_at)} (2 hari kerja).</AlertDescription>
          </Alert>
        )}

        <SelectField
          id="note-status"
          label="Status Tindak Lanjut"
          value={status}
          onChange={(value) => setStatus((value || "read") as NoteStatus)}
          options={NOTE_STATUS_OPTIONS.filter((option) => option.value !== "new").map((option) => ({ value: option.value, label: option.label }))}
          disabled={saving}
        />
        <SelectField
          id="note-owner"
          label="Penanggung Jawab"
          value={ownerId}
          onChange={setOwnerId}
          options={owners}
          emptyLabel="Belum ditentukan"
          disabled={saving}
        />
        <TextAreaField
          id="note-follow-up"
          label="Catatan Tindak Lanjut (internal)"
          value={followUp}
          onChange={setFollowUp}
          disabled={saving}
          placeholder="Cth. Jadwalkan briefing pembagian blok dengan Mandor Kebun hari Kamis."
        />

        <div className="flex flex-col gap-1.5">
          <p className="typo-label-m text-fg-primary">Log akses</p>
          {note.access_logs.length === 0 ? (
            <p className="typo-body-s text-fg-tertiary">Belum ada.</p>
          ) : (
            <ul className="flex flex-col gap-1 typo-body-s text-fg-secondary">
              {note.access_logs.map((log, index) => (
                <li key={`${log.created_at}-${index}`}>
                  {ACCESS_ACTION_LABEL[log.action]} {log.user_name} · {formatDateTime(log.created_at)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <SheetFooter className="flex-row justify-end">
        <Button onClick={save} disabled={saving}>
          <Save />
          {saving ? "Menyimpan..." : "Simpan"}
        </Button>
      </SheetFooter>
    </>
  );
}
