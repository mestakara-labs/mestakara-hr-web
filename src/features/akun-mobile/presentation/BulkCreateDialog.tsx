"use client";

import { useMemo, useState } from "react";
import { Download, Users } from "lucide-react";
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
import { Input } from "@mestakara/ui/input";
import { toast } from "@mestakara/ui/sonner";

import { ApiError } from "@/lib/http-client";
import { formatOptionalPositionTitle } from "@/features/jabatan";

import { akunMobileModule } from "../akun-mobile.factory";
import type { BulkCreateResult, MobileAccountRow } from "../domain/mobile-account";
import { CASUAL_STATUS, shortEmploymentStatus } from "../domain/mobile-account-rules";
import { CopyButton } from "./PasswordField";

/**
 * Dialog BUAT AKUN MASSAL: pilih karyawan tanpa akun (bawaan: semua Casual), server membuat kata sandi acak.
 * Hasilnya (pengenal + kata sandi awal) tampil SEKALI dan bisa diunduh sebagai CSV untuk dibagikan.
 */
export function BulkCreateDialog({
  candidates,
  onClose,
  onCreated,
}: {
  candidates: MobileAccountRow[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(candidates.filter((row) => row.employee.employment_status === CASUAL_STATUS).map((row) => row.employee.id)),
  );
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BulkCreateResult | null>(null);

  const visible = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return candidates.filter((row) => !keyword || row.employee.name.toLowerCase().includes(keyword));
  }, [candidates, search]);

  function toggle(id: string, checked: boolean) {
    setSelected((previous) => {
      const next = new Set(previous);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await akunMobileModule.repository.createBulk([...selected]);
      setResult(response.data);
      toast.success(`${response.data.created.length} akun berhasil dibuat`);
      onCreated();
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  function downloadCsv() {
    if (!result) return;
    const lines = [
      "Nama,Pengenal Login,Kata Sandi Awal",
      ...result.created.map((row) => [row.name, row.login_hint, row.password].map((cell) => `"${cell.replaceAll('"', '""')}"`).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Akun Mobile Baru.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl" onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{result ? "Hasil Buat Akun Massal" : "Buat Akun Massal"}</DialogTitle>
          <DialogDescription>
            {result
              ? "Kata sandi awal hanya ditampilkan sekali. Unduh atau salin sebelum menutup dialog, lalu serahkan langsung ke masing-masing karyawan."
              : "Pilih karyawan yang belum punya akun. Kata sandi awal dibuat acak oleh sistem untuk setiap akun."}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="flex flex-col gap-3">
            {result.failed.length > 0 && (
              <Alert variant="warning">
                <AlertDescription>
                  {result.failed.length} akun gagal dibuat:{" "}
                  {result.failed.map((row) => `${row.name} (${row.reason})`).join("; ")}
                </AlertDescription>
              </Alert>
            )}
            <ul className="divide-y divide-border rounded-lg border border-border">
              {result.created.map((row) => (
                <li key={row.employee_id} className="flex items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="typo-label-m text-fg-heading">{row.name}</p>
                    <p className="typo-body-s text-fg-tertiary">{row.login_hint}</p>
                  </div>
                  <span className="font-mono typo-body-m text-fg-brand">{row.password}</span>
                  <CopyButton text={row.password} />
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {error && (
              <Alert variant="danger">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="flex items-center gap-3">
              <Input aria-label="Cari karyawan" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari nama..." />
              <span className="shrink-0 typo-body-s text-fg-secondary">{selected.size} dipilih</span>
            </div>
            {candidates.length === 0 ? (
              <p className="py-6 text-center typo-body-s text-fg-tertiary">Semua karyawan sudah punya akun.</p>
            ) : (
              <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                {visible.map((row) => (
                  <li key={row.employee.id}>
                    <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-subtle">
                      <Checkbox
                        checked={selected.has(row.employee.id)}
                        onCheckedChange={(checked) => toggle(row.employee.id, checked === true)}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block typo-label-m text-fg-heading">{row.employee.name}</span>
                        <span className="block typo-body-s text-fg-tertiary">
                          {[shortEmploymentStatus(row.employee.employment_status), formatOptionalPositionTitle(row.employee.position_title, row.employee.position_description), row.employee.sub_unit?.name]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <DialogFooter>
          {result ? (
            <>
              <Button variant="outline" onClick={downloadCsv} disabled={result.created.length === 0}>
                <Download />
                Unduh CSV
              </Button>
              <Button onClick={onClose}>Selesai</Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={onClose} disabled={saving}>
                Batal
              </Button>
              <Button onClick={save} disabled={saving || selected.size === 0}>
                <Users />
                {saving ? "Membuat akun..." : `Buat ${selected.size} Akun`}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
