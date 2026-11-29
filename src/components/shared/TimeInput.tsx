"use client";

import { useEffect, useRef, useState, type ComponentProps, type FocusEvent } from "react";
import { Clock } from "lucide-react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@mestakara/ui/input-group";
import { Popover, PopoverAnchor, PopoverContent } from "@mestakara/ui/popover";
import { cn } from "cn";

import { parseTypedTime, toHourMinute } from "@/lib/time";

type TimeInputProps = Omit<ComponentProps<"input">, "type" | "value" | "onChange" | "defaultValue" | "step"> & {
  /** Jam "HH:MM"; "" = belum diisi */
  value: string;
  /** Selalu menerima "HH:MM" yang sah, atau "" bila dikosongkan */
  onChange: (value: string) => void;
  /** Jarak pilihan menit di daftar (ketikan tetap bebas per menit). Bawaan 1. */
  minuteStep?: number;
};

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, "0"));

/**
 * ISIAN JAM bersama (24 jam, hanya JAM dan MENIT — tanpa detik, sesuai backend `date_format:H:i`).
 * Dibangun dari InputGroup + Popover @mestakara/ui supaya tampilannya sama dengan isian lain.
 *
 *   [ 07:30          🕒 ]      <- bisa diketik: "730", "7.30", "07:30" -> 07:30
 *   ┌───────────────┐
 *   │  Jam   Menit  │          <- klik ikon jam: pilih dari daftar
 *   │ [07]    00    │
 *   │  08    [30]   │
 *   └───────────────┘
 *
 * Ketikan yang belum lengkap tidak dikirim; saat keluar dari isian, ketikan dibaca ulang
 * ("7" -> "07:00"). Ketikan yang bukan jam dikembalikan ke nilai terakhir yang sah.
 * Pakai komponen ini untuk semua isian jam, jangan `<Input type="time">`.
 */
export function TimeInput({ value, onChange, minuteStep = 1, className, disabled, placeholder = "JJ:MM", onBlur, ...inputProps }: TimeInputProps) {
  const normalized = toHourMinute(value);
  const [draft, setDraft] = useState(normalized);
  const [lastValue, setLastValue] = useState(normalized);
  const [open, setOpen] = useState(false);

  // Nilai dari luar berubah (mis. "Terapkan ke semua") -> tampilkan nilai baru.
  if (normalized !== lastValue) {
    setLastValue(normalized);
    setDraft(normalized);
  }

  const [hour, minute] = normalized ? normalized.split(":") : ["", ""];

  function emit(next: string) {
    setDraft(next);
    setLastValue(next);
    if (next !== normalized) onChange(next);
  }

  function handleType(text: string) {
    const masked = maskTime(text);
    setDraft(masked);
    if (masked === "") emit("");
    else if (/^\d{2}:\d{2}$/.test(masked)) {
      const parsed = parseTypedTime(masked);
      if (parsed) emit(parsed);
    }
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    const parsed = parseTypedTime(draft);
    if (draft.trim() === "") emit("");
    else if (parsed) emit(parsed);
    else setDraft(normalized); // bukan jam -> kembali ke nilai terakhir yang sah
    onBlur?.(event);
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <InputGroup className={cn("w-full", className)}>
          <InputGroupInput
            {...inputProps}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder={placeholder}
            disabled={disabled}
            value={draft}
            onChange={(event) => handleType(event.target.value)}
            onBlur={handleBlur}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" && event.altKey) {
                event.preventDefault();
                setOpen(true);
              }
            }}
            className="tabular-nums"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="icon-xs" aria-label="Pilih jam" disabled={disabled} onClick={() => setOpen((current) => !current)}>
              <Clock />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </PopoverAnchor>
      <PopoverContent align="start" className="w-auto p-2" onOpenAutoFocus={(event) => event.preventDefault()}>
        <div className="flex gap-1">
          <TimeColumn
            label="Jam"
            options={HOURS}
            selected={hour}
            onPick={(picked) => emit(`${picked}:${minute || "00"}`)}
          />
          <div className="w-px self-stretch bg-border" aria-hidden />
          <TimeColumn
            label="Menit"
            options={minuteOptions(minuteStep, minute)}
            selected={minute}
            onPick={(picked) => {
              emit(`${hour || "00"}:${picked}`);
              setOpen(false);
            }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Rapikan ketikan menjadi pola "JJ:MM" selagi diketik:
 *   "7"    -> "07"      (jam 70-an tidak ada, jadi 7 = jam 07)
 *   "073"  -> "07:3"    (titik dua muncul sendiri)
 *   "253"  -> "02:53"   (25 bukan jam)
 *   "7.3"  -> "7:3"     (pemisah yang diketik dipertahankan; dibaca ulang saat keluar isian)
 * Huruf dan simbol lain dibuang.
 */
function maskTime(text: string): string {
  const cleaned = text.replace(/[^\d:.]/g, "").replace(".", ":");
  if (cleaned.includes(":")) {
    const [hour, minute = ""] = cleaned.split(":");
    return `${hour.slice(0, 2)}:${minute.replace(/\D/g, "").slice(0, 2)}`;
  }
  let digits = cleaned;
  if (digits && Number(digits[0]) > 2) digits = `0${digits}`;
  else if (digits.length >= 2 && Number(digits.slice(0, 2)) > 23) digits = `0${digits}`;
  digits = digits.slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** Pilihan menit per `step`, ditambah menit terpilih bila tidak jatuh di kelipatannya. */
function minuteOptions(step: number, selected: string): string[] {
  const safeStep = Math.min(Math.max(Math.round(step), 1), 30);
  const options = Array.from({ length: Math.ceil(60 / safeStep) }, (_, index) => String(index * safeStep).padStart(2, "0"));
  if (selected && !options.includes(selected)) options.push(selected);
  return options.sort();
}

/** Satu kolom daftar (Jam atau Menit); pilihan terpilih digulir ke tengah saat dibuka. */
function TimeColumn({ label, options, selected, onPick }: { label: string; options: string[]; selected: string; onPick: (value: string) => void }) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Gulir di dalam kolom saja (scrollIntoView ikut menggulir halaman/dialog).
    const list = listRef.current;
    const active = list?.querySelector<HTMLElement>("[aria-selected=true]");
    if (list && active) list.scrollTop = active.offsetTop - list.clientHeight / 2 + active.clientHeight / 2;
  }, [selected]);

  return (
    <div className="flex w-16 flex-col">
      <span className="px-2 pb-1 text-center typo-label-s text-fg-tertiary">{label}</span>
      <div ref={listRef} role="listbox" aria-label={label} className="relative flex h-56 flex-col gap-0.5 overflow-y-auto pr-0.5">
        {options.map((option) => {
          const isSelected = option === selected;
          return (
            <button
              key={option}
              type="button"
              role="option"
              aria-selected={isSelected}
              onClick={() => onPick(option)}
              className={cn(
                "shrink-0 rounded-sm px-2 py-1.5 text-center typo-body-m tabular-nums outline-none focus-visible:ring-1 focus-visible:ring-focus",
                isSelected ? "bg-primary text-fg-on-brand hover:bg-primary-hover" : "text-fg-primary hover:bg-brand-subtle hover:text-fg-brand",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}
