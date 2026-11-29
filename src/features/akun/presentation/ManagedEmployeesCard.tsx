"use client";

import { useMemo, useState } from "react";
import { CheckCheck, RotateCcw } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";
import { Card, CardContent } from "@mestakara/ui/card";

import { FieldNote } from "@/components/shared/FieldNote";
import { FilterChip } from "@/components/shared/FilterChip";

import { countManaged, managedBadgeText } from "../domain/managed-employee-rules";
import type { AccountEmployeeOption } from "../domain/user-account";
import { ManagedEmployeesTable } from "./ManagedEmployeesTable";

/** Tampilan tabel: semua karyawan, yang dicentang saja, atau yang belum dicentang saja. */
type ManagedView = "all" | "selected" | "unselected";

interface ManagedEmployeesCardProps {
  /** Semua karyawan aktif yang bisa dipilih */
  options: AccountEmployeeOption[];
  /** Subunit akun */
  subUnit: { id: string; name: string };
  selectedIds: string[];
  onChange: (selectedIds: string[]) => void;
  /** Centang bawaan untuk tombol "Kembalikan bawaan" */
  defaultIds: string[];
  /** "create" = Tambah Akun (tabel tersaring ke subunit), "edit" = Edit Karyawan Dikelola (tampilan Dipilih) */
  mode: "create" | "edit";
  /** Pesan error daftar (mis. belum ada yang dicentang) */
  error?: string;
}

/**
 * KARTU KARYAWAN YANG DIKELOLA:
 *
 *   Karyawan yang Dikelola                                  [46 dari 48 dipilih]
 *   Admin hanya bisa melihat dan mengelola data karyawan yang dicentang. ...
 *   (Semua) (Dipilih 46) (Belum dipilih 2)          [Pilih Semua] [Kembalikan bawaan]
 *   ┌ ☐ | No | Nama | NIK | No. Registrasi | Subunit | Bidang | BRM | Jabatan | Status ┐
 *   Catatan: ...
 *
 * "Pilih Semua" mencentang semua baris yang lolos saringan tabel saat ini (semua halaman).
 */
export function ManagedEmployeesCard({
  options,
  subUnit,
  selectedIds,
  onChange,
  defaultIds,
  mode,
  error,
}: ManagedEmployeesCardProps) {
  const isCreate = mode === "create";
  const [view, setView] = useState<ManagedView>(isCreate ? "all" : "selected");
  // Isi tampilan Dipilih / Belum dipilih DIKUNCI saat chip diklik, supaya baris yang baru dicentang / dilepas
  // tidak langsung hilang dari tabel (masih bisa dibatalkan). null = tampilan Semua.
  const [viewIds, setViewIds] = useState<Set<string> | null>(() => (isCreate ? null : new Set(selectedIds)));
  const [filteredRows, setFilteredRows] = useState<AccountEmployeeOption[]>([]);

  const shownOptions = useMemo(
    () => (viewIds ? options.filter((option) => viewIds.has(option.employee.id)) : options),
    [options, viewIds],
  );

  /** Ganti tampilan: kunci daftar baris yang dipilih / belum dipilih SAAT INI. */
  function openView(next: ManagedView) {
    const selected = new Set(selectedIds);
    setView(next);
    if (next === "all") setViewIds(null);
    else {
      const wanted = next === "selected";
      setViewIds(new Set(options.filter((option) => selected.has(option.employee.id) === wanted).map((option) => option.employee.id)));
    }
  }

  const summary = countManaged(selectedIds, options, subUnit.id);
  const subUnitTotal = options.filter((option) => option.employee.sub_unit?.id === subUnit.id).length;

  function selectAllFiltered() {
    const ids = new Set(selectedIds);
    for (const row of filteredRows) ids.add(row.employee.id);
    onChange([...ids]);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="typo-h4 text-fg-heading">Karyawan yang Dikelola</h2>
            <p className="mt-1 typo-body-s text-fg-secondary">
              Admin hanya bisa melihat dan mengelola data karyawan yang dicentang. Bawaannya semua karyawan aktif di
              subunit terpilih.
            </p>
          </div>
          <Badge variant="success" className="shrink-0">
            {managedBadgeText(summary, subUnitTotal, isCreate)}
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterChip active={view === "all"} onClick={() => openView("all")}>
            Semua
          </FilterChip>
          <FilterChip active={view === "selected"} onClick={() => openView("selected")}>
            Dipilih ({selectedIds.length})
          </FilterChip>
          <FilterChip active={view === "unselected"} onClick={() => openView("unselected")}>
            Belum dipilih ({options.length - summary.total})
          </FilterChip>
          <div className="flex gap-2 sm:ml-auto">
            <Button type="button" variant="outline" size="sm" onClick={selectAllFiltered} disabled={filteredRows.length === 0}>
              <CheckCheck />
              Pilih Semua
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                onChange(defaultIds);
                openView("all");
              }}
            >
              <RotateCcw />
              Kembalikan bawaan
            </Button>
          </div>
        </div>

        <p className="typo-body-s text-fg-tertiary">
          {isCreate
            ? `Kolom Subunit terfilter ke ${subUnit.name} (subunit admin). Hapus filter corong untuk mencari dan menambah karyawan dari subunit lain.`
            : "Tampilan awal: karyawan yang dipilih dari semua subunit. Buka Semua / Belum dipilih untuk menambah karyawan lain."}
        </p>

        {error && <p className="typo-body-s text-fg-danger">{error}</p>}

        <ManagedEmployeesTable
          // Ganti subunit (Tambah Akun) = tabel dibuat ulang supaya saringan Subunit ikut subunit baru.
          key={isCreate ? subUnit.id : "edit"}
          options={shownOptions}
          selection={{ selectedIds, onChange }}
          subUnitName={isCreate ? subUnit.name : null}
          onFilteredRowsChange={setFilteredRows}
        />

        <FieldNote>
          {isCreate
            ? "kembali ke Langkah 1 lalu ganti Subunit akan mengembalikan centang ke semua karyawan aktif subunit baru. Karyawan nonaktif otomatis keluar dari daftar; karyawan yang dimutasi tetap ada; karyawan baru harus dicentang manual."
            : "hanya karyawan aktif yang bisa dipilih. Karyawan nonaktif otomatis keluar dari daftar; karyawan yang dimutasi tetap ada; karyawan baru harus dicentang manual."}
        </FieldNote>
      </CardContent>
    </Card>
  );
}
