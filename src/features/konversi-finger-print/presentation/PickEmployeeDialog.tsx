"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Check, EyeOff, Search, UserSearch } from "lucide-react";
import { Avatar, AvatarFallback } from "@mestakara/ui/avatar";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@mestakara/ui/input-group";
import { cn } from "cn";

import { FieldNote } from "@/components/shared/FieldNote";
import { PageError } from "@/components/shared/PageState";
import { useLoad } from "@/hooks/useLoad";
import { getInitials } from "@/lib/initials";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import type { EmployeeSuggestion, MatchEmployee } from "../domain/fingerprint-conversion";

/** Jeda mengetik sebelum pencarian dikirim (ms). */
const SEARCH_DELAY = 350;

/** Pilihan di pop up: karyawan, atau abaikan ID ini. */
export type EmployeePick = { kind: "employee"; employee: MatchEmployee } | { kind: "ignore" };

interface PickEmployeeDialogProps {
  /** ID mesin yang dicocokkan; null = pop up tertutup */
  machineId: string | null;
  machineName: string;
  /** Keterangan tambahan di bawah judul, mis. "ada scan 3 hari" */
  info?: string;
  /** Ambil saran (nama mirip) + hasil cari */
  loadOptions: (search: string) => Promise<EmployeeSuggestion[]>;
  /** Tampilkan pilihan "Abaikan ID ini" */
  allowIgnore?: boolean;
  /** Catatan di bawah daftar, mis. "Pilihan ini belum disimpan..." */
  note?: string;
  confirmLabel?: string;
  onPick: (pick: EmployeePick) => void;
  onClose: () => void;
}

/**
 * POP UP PILIH KARYAWAN untuk satu ID mesin (langkah Cocokkan Karyawan & tab Pemetaan ID Mesin):
 *
 *   Pilih Karyawan untuk ID Mesin 1514
 *   Nama di mesin: HERI KASRI · ada scan 3 hari
 *   [🔍 Cari nama atau No. Registrasi...]
 *   Saran (nama mirip)
 *   (●) HK Heri Kasrian   No. Reg 1541 · Casual Harian · Gunung Mas     [Mirip 92%]
 *   ( ) HK Hery Kusnadi   No. Reg 1415 · ...                            [Mirip 64%]
 *   ( ) 👁 Abaikan ID ini  Mis. tamu, vendor, atau ID uji coba.
 *                                            [Batal] [Pakai Karyawan Ini]
 */
export function PickEmployeeDialog({
  machineId,
  machineName,
  info,
  loadOptions,
  allowIgnore = true,
  note,
  confirmLabel = "Pakai Karyawan Ini",
  onPick,
  onClose,
}: PickEmployeeDialogProps) {
  return (
    <Dialog open={machineId !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        {/* Isi dibuat ulang setiap ID berganti, supaya pencarian & pilihan mulai dari kosong. */}
        {machineId !== null && (
          <PickEmployeeContent
            key={machineId}
            machineId={machineId}
            machineName={machineName}
            info={info}
            loadOptions={loadOptions}
            allowIgnore={allowIgnore}
            note={note}
            confirmLabel={confirmLabel}
            onPick={onPick}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PickEmployeeContent({
  machineId,
  machineName,
  info,
  loadOptions,
  allowIgnore,
  note,
  confirmLabel,
  onPick,
  onClose,
}: Omit<PickEmployeeDialogProps, "machineId"> & { machineId: string }) {
  const [typed, setTyped] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<EmployeePick | null>(null);

  // Pencarian dikirim setelah user berhenti mengetik sebentar.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(typed.trim()), SEARCH_DELAY);
    return () => clearTimeout(timer);
  }, [typed]);

  const options = useLoad(() => loadOptions(search), [machineId, search]);
  const isSelected = (employeeId: string) => selected?.kind === "employee" && selected.employee.id === employeeId;

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <UserSearch className="size-5 text-fg-brand" />
          Pilih Karyawan untuk ID Mesin {machineId}
        </DialogTitle>
        <DialogDescription>
          Nama di mesin: <strong>{machineName}</strong>
          {info && ` · ${info}`}
        </DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-3">
        <InputGroup>
          <InputGroupAddon>
            <Search className="size-4" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="Cari nama atau No. Registrasi..."
            aria-label="Cari karyawan"
          />
        </InputGroup>
        <FieldNote>Hanya karyawan aktif pada periode ini.</FieldNote>

        <p className="typo-label-m text-fg-secondary">{search ? "Hasil pencarian" : "Saran (nama mirip)"}</p>
        {options.error && <PageError message={options.error} />}
        {options.loading && <p className="typo-body-s text-fg-tertiary">Memuat saran...</p>}
        {options.data && options.data.length === 0 && (
          <p className="typo-body-s text-fg-tertiary">Tidak ada karyawan yang cocok.</p>
        )}

        <div role="radiogroup" aria-label="Pilihan karyawan" className="flex max-h-72 flex-col gap-2 overflow-y-auto">
          {options.data?.map(({ employee, similarity }) => (
            <OptionCard
              key={employee.id}
              checked={isSelected(employee.id)}
              onSelect={() => setSelected({ kind: "employee", employee })}
              media={
                <Avatar className="size-8">
                  <AvatarFallback>{getInitials(employee.name)}</AvatarFallback>
                </Avatar>
              }
              title={employee.name}
              description={[
                `No. Reg ${employee.registration_number}`,
                employee.employment_status,
                formatOptionalPositionTitle(employee.position_name, employee.position_description),
                employee.sub_unit_name,
              ]
                .filter(Boolean)
                .join(" · ")}
              badge={
                <Badge variant={similarity >= 80 ? "success" : "neutral"} dot={false}>
                  Mirip {similarity}%
                </Badge>
              }
            />
          ))}

          {allowIgnore && (
            <OptionCard
              checked={selected?.kind === "ignore"}
              onSelect={() => setSelected({ kind: "ignore" })}
              media={
                <span className="flex size-8 items-center justify-center rounded-full bg-muted text-fg-secondary">
                  <EyeOff className="size-4" />
                </span>
              }
              title="Abaikan ID ini"
              description="Mis. tamu, vendor, atau ID uji coba. Scan-nya tidak dipakai."
            />
          )}
        </div>

        {note && <FieldNote>{note}</FieldNote>}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Batal
        </Button>
        <Button disabled={selected === null} onClick={() => selected && onPick(selected)}>
          <Check />
          {selected?.kind === "ignore" ? "Abaikan ID Ini" : confirmLabel}
        </Button>
      </DialogFooter>
    </>
  );
}

/** Satu kartu pilihan berbentuk radio. */
function OptionCard({
  checked,
  onSelect,
  media,
  title,
  description,
  badge,
}: {
  checked: boolean;
  onSelect: () => void;
  media: ReactNode;
  title: string;
  description: string;
  badge?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-lg border p-3 text-left",
        checked ? "border-brand bg-brand-subtle" : "border-border hover:bg-subtle",
      )}
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-full border-2",
          checked ? "border-brand" : "border-border",
        )}
      >
        {checked && <span className="size-2 rounded-full bg-brand" />}
      </span>
      {media}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="typo-label-m text-fg-heading">{title}</span>
        <span className="typo-body-s text-fg-secondary">{description}</span>
      </span>
      {badge}
    </button>
  );
}
