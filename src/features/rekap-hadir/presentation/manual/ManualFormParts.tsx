"use client";

import { Badge } from "@mestakara/ui/badge";
import { Field, FieldLabel } from "@mestakara/ui/field";
import { RadioGroup, RadioGroupItem } from "@mestakara/ui/radio-group";
import { Textarea } from "@mestakara/ui/textarea";

import { FieldNote } from "@/components/shared/FieldNote";
import { TimeInput } from "@/components/shared/TimeInput";
import { FilterChip } from "@/components/shared/FilterChip";
import { RequiredMark } from "@/components/shared/RequiredMark";

import type { ManualShift } from "../../domain/manual-attendance";
import { clockNote, QUICK_REASONS, REASON_MAX } from "../../domain/manual-attendance-rules";

/**
 * Isian ALASAN ABSEN MANUAL: teks bebas wajib + tombol jawaban cepat yang mengisi teks (keputusan pemilik).
 *
 *   Alasan Absen Manual *
 *   [HP rusak atau hilang] [Tidak punya HP] [Gangguan sinyal] [Lupa absen] [Aplikasi bermasalah]
 *   [ HP karyawan jatuh ke saluran air, ...                                                    ]
 *   Catatan: tulis alasan yang jelas (5–500 karakter); tercatat di Log Audit.
 */
export function ReasonField({
  id,
  value,
  onChange,
  error,
  disabled,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>
        Alasan Absen Manual <RequiredMark />
      </FieldLabel>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Jawaban cepat alasan">
        {QUICK_REASONS.map((reason) => (
          <FilterChip key={reason} active={value === reason} disabled={disabled} onClick={() => onChange(reason)}>
            {reason}
          </FilterChip>
        ))}
      </div>
      <Textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={REASON_MAX}
        rows={2}
        disabled={disabled}
        placeholder="Tulis alasan, atau pilih jawaban cepat di atas lalu lengkapi."
        aria-invalid={Boolean(error)}
      />
      <FieldNote>tulis alasan yang jelas (5–{REASON_MAX} karakter); alasan tercatat di Log Audit.</FieldNote>
      {error && <p className="typo-body-s text-fg-danger">{error}</p>}
    </Field>
  );
}

/** Pilihan radio sederhana dalam satu baris (Jenis Absen, Lokasi). */
export function RadioRow<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  disabled,
}: {
  id: string;
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  return (
    <Field>
      <FieldLabel>
        {label} <RequiredMark />
      </FieldLabel>
      <RadioGroup
        value={value}
        onValueChange={(next) => onChange(next as T)}
        disabled={disabled}
        aria-label={label}
        className="flex flex-wrap gap-x-6 gap-y-2"
      >
        {options.map((option) => (
          <label key={option.value} htmlFor={`${id}-${option.value}`} className="flex cursor-pointer items-center gap-2 typo-body-m">
            <RadioGroupItem id={`${id}-${option.value}`} value={option.value} />
            {option.label}
          </label>
        ))}
      </RadioGroup>
    </Field>
  );
}

/**
 * Isian JAM (HH:MM) + keterangan terhadap shift:
 *
 *   Jam Masuk *
 *   [07.20        🕒]
 *   Keterangan: [Terlambat 20 menit]
 */
export function TimeField({
  id,
  label,
  value,
  onChange,
  shift,
  kind,
  required = true,
  error,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  shift: ManualShift | null;
  kind: "in" | "out";
  required?: boolean;
  error?: string;
  disabled?: boolean;
}) {
  const note = clockNote(value, shift, kind);
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>
        {label} {required && <RequiredMark />}
      </FieldLabel>
      <TimeInput id={id} value={value} onChange={onChange} disabled={disabled} aria-invalid={Boolean(error)} />
      {note && (
        <p className="flex items-center gap-2 typo-body-s text-fg-tertiary">
          Keterangan:
          <Badge variant={note.code === "on_time" ? "success" : "warning"} dot={false}>
            {note.label}
          </Badge>
        </p>
      )}
      {error && <p className="typo-body-s text-fg-danger">{error}</p>}
    </Field>
  );
}

/** "Shift Pagi · 07.00–14.00" (dipakai di beberapa bagian form). */
export function shiftLabel(shift: ManualShift | null): string {
  return shift ? `Shift ${shift.name} · ${shift.start.replace(":", ".")}–${shift.end.replace(":", ".")}` : "Tidak ada jadwal";
}
