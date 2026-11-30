"use client";

import { useState } from "react";
import { Link2, Save } from "lucide-react";
import { Alert, AlertDescription } from "@mestakara/ui/alert";
import { Button } from "@mestakara/ui/button";
import { Checkbox } from "@mestakara/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@mestakara/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { MATCH_METHOD_INFO, type PendingMapping } from "../domain/fingerprint-rules";

import { TwoLine } from "./TwoLine";

interface SaveMappingDialogProps {
  open: boolean;
  items: PendingMapping[];
  saving: boolean;
  onSave: () => void;
  onClose: () => void;
}

/**
 * Pop up konfirmasi SIMPAN N PEMETAAN ID MESIN (tombol "Simpan Pemetaan (N)" di langkah 2):
 *
 *   ID Mesin | Nama di Mesin | Dipetakan ke                   | Jenis
 *   5071     | RUDI HARTONO  | Rudi Hartanto · No. Reg 5071   | Nama berbeda, dikonfirmasi
 *   [✓] Saya sudah memastikan pasangan ID mesin dan karyawan di atas benar.
 *                                                    [Batal] [Simpan Pemetaan]
 */
export function SaveMappingDialog({ open, items, saving, onSave, onClose }: SaveMappingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && !saving && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        {/* Isi dibuat ulang setiap dibuka supaya centang mulai dari kosong. */}
        {open && <SaveMappingContent items={items} saving={saving} onSave={onSave} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}

function SaveMappingContent({ items, saving, onSave, onClose }: Omit<SaveMappingDialogProps, "open">) {
  const [confirmed, setConfirmed] = useState(false);

  return (
    <>
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Link2 className="size-5 text-fg-brand" />
          Simpan {items.length} Pemetaan ID Mesin?
        </DialogTitle>
        <DialogDescription>Periksa pasangan di bawah sebelum disimpan.</DialogDescription>
      </DialogHeader>

      <div className="max-h-72 overflow-auto rounded-lg border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>ID Mesin</TableHead>
              <TableHead>Nama di Mesin</TableHead>
              <TableHead>Dipetakan ke</TableHead>
              <TableHead>Jenis</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.machine_id}>
                <TableCell>{item.machine_id}</TableCell>
                <TableCell className="whitespace-nowrap">{item.machine_name}</TableCell>
                <TableCell>
                  {item.employee ? (
                    <TwoLine
                      strong
                      main={item.employee.name}
                      sub={[`No. Reg ${item.employee.registration_number}`, item.employee.sub_unit_name].filter(Boolean).join(" · ")}
                    />
                  ) : (
                    <span className="typo-body-s text-fg-tertiary">Diabaikan</span>
                  )}
                </TableCell>
                <TableCell className="typo-body-s">{MATCH_METHOD_INFO[item.method].pendingNote}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Alert variant="info">
        <AlertDescription>
          Pemetaan disimpan di tab Pemetaan ID Mesin atas nama Anda dan dipakai otomatis pada konversi berikutnya. Bisa
          diubah atau dilepas di sana kapan saja.
        </AlertDescription>
      </Alert>

      <label className="flex items-start gap-2 typo-body-m text-fg-primary">
        <Checkbox checked={confirmed} onCheckedChange={(checked) => setConfirmed(checked === true)} className="mt-0.5" />
        Saya sudah memastikan pasangan ID mesin dan karyawan di atas benar.
      </label>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Batal
        </Button>
        <Button onClick={onSave} disabled={!confirmed || saving}>
          <Save />
          {saving ? "Menyimpan..." : "Simpan Pemetaan"}
        </Button>
      </DialogFooter>
    </>
  );
}
