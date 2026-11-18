"use client";

import { useState } from "react";
import { Check, Copy, Dices } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Field, FieldError, FieldLabel } from "@mestakara/ui/field";
import { Input } from "@mestakara/ui/input";

import { FieldNote } from "@/components/shared/FieldNote";
import { RequiredMark } from "@/components/shared/RequiredMark";

import { generatePassword } from "../domain/mobile-account-rules";

/**
 * Isian KATA SANDI AWAL yang terlihat (bukan titik-titik), karena admin harus menyerahkannya ke karyawan.
 *
 *   Kata Sandi Awal *
 *   [ Kebun#4821        ] [🎲 Buat Acak]
 */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  note,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  note?: string;
}) {
  return (
    <Field data-invalid={Boolean(error)}>
      <FieldLabel htmlFor={id}>
        {label} <RequiredMark />
      </FieldLabel>
      <div className="flex gap-2">
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          disabled={disabled}
          autoComplete="off"
          className="font-mono"
        />
        <Button type="button" variant="outline" onClick={() => onChange(generatePassword())} disabled={disabled}>
          <Dices />
          Buat Acak
        </Button>
      </div>
      {note && <FieldNote>{note}</FieldNote>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

/** Tombol salin teks ke clipboard, mis. kata sandi awal. */
export function CopyButton({ text, label = "Salin" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={copy} aria-label={`${label}: ${text}`}>
      {copied ? <Check /> : <Copy />}
      {copied ? "Tersalin" : label}
    </Button>
  );
}
