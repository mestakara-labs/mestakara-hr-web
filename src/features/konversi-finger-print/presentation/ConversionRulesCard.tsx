"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { toast } from "@mestakara/ui/sonner";
import { Switch } from "@mestakara/ui/switch";

import { ABILITY } from "@/features/auth";
import { useAuth } from "@/features/auth/ui";
import { useLoad } from "@/hooks/useLoad";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";

import { errorMessageOf } from "./conversion-error";
import { formatShortDateTime } from "./TwoLine";

/**
 * Kartu ATURAN KONVERSI (langkah 1):
 *
 *   ① Ada scan pada tanggal itu → K
 *   ② Tidak ada scan → L bila jadwal libur, selain itu kosong
 *   ③ Pulang shift malam ikut hari sebelumnya                 [● ]   ← pengaturan tersimpan
 *   ④ I, S, C, DW tidak dibaca dari mesin
 *   ⑤ Yang berlaku data terakhir
 *   ⑥ Menggantikan Unggah Absensi Excel
 *
 * Aturan ③ disimpan di server dan berlaku terus (semua konversi berikutnya) sampai diganti. Hanya Superadmin
 * (pemegang hak master.kelola, sama dengan Pengaturan Lembur) yang bisa mengubahnya; yang lain hanya melihat.
 */
export function ConversionRulesCard({ disabled = false }: { disabled?: boolean }) {
  const { data: settings, error, reload } = useLoad(() => konversiFingerPrintModule.conversions.getSettings(), []);
  const [saving, setSaving] = useState(false);
  const canChange = useAuth().can(ABILITY.masterManage);

  async function toggleCarryOver(checked: boolean) {
    setSaving(true);
    try {
      const response = await konversiFingerPrintModule.conversions.updateSettings({ night_shift_carry_over: checked });
      toast.success(response.message || "Aturan konversi disimpan", {
        description: "Berlaku untuk pratinjau dan konversi berikutnya sampai diganti.",
      });
      reload();
    } catch (saveError) {
      toast.error(errorMessageOf(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aturan Konversi</CardTitle>
        <CardDescription>Berlaku untuk semua baris file ini.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Rule number={1} title="Ada scan pada tanggal itu → K" description="Minimal 1 jam scan dihitung masuk kerja, termasuk scan tunggal." />
        <Rule
          number={2}
          title="Tidak ada scan → L bila jadwal libur, selain itu kosong"
          description="Kode dari Unggah Excel selain K tetap dipakai. L diambil dari Jadwal Kerja hari itu (termasuk jadwal Draf). Sel kosong = tidak masuk (tidak dibayar)."
        />
        <Rule
          number={3}
          title="Pulang shift malam ikut hari sebelumnya"
          description={
            <>
              Bila Jadwal Kerja hari sebelumnya shift malam (melewati tengah malam), scan pulangnya setelah tengah malam
              dihitung untuk hari itu, tanpa batas jam, dan tidak membuat K baru pada tanggalnya. Pengaturan ini disimpan dan
              dipakai terus sampai diganti.
              {settings?.updated_at &&
                ` Terakhir diubah ${formatShortDateTime(settings.updated_at)}${settings.updated_by ? ` oleh ${settings.updated_by.name}` : ""}.`}
              {!canChange && " Hanya Superadmin yang bisa mengubahnya."}
              {error && <span className="block text-fg-danger">{error}</span>}
            </>
          }
          control={
            <Switch
              aria-label="Scan dini hari ikut hari sebelumnya"
              checked={settings?.night_shift_carry_over ?? false}
              onCheckedChange={toggleCarryOver}
              disabled={disabled || saving || !settings || !canChange}
            />
          }
        />
        <Rule
          number={4}
          title="I, S, C, DW tidak dibaca dari mesin"
          description="Diisi dari pengajuan yang disetujui atau koreksi manual."
        />
        <Rule
          number={5}
          title="Yang berlaku data terakhir"
          description="Tanggal yang ada scan menjadi K walaupun sebelumnya dari pengajuan, aplikasi mobile, atau koreksi manual; data lama disimpan sebagai referensi. Tanggal tanpa scan tidak mengubah data itu."
        />
        <Rule
          number={6}
          title="Menggantikan data Unggah Absensi Excel bila ada scan"
          description="Tanggal yang ada scan menjadi K menggantikan kode dari Unggah Excel. Tanggal tanpa scan tetap memakai kode Unggah Excel (I, S, C, DW, L); K dari Excel di tanggal tanpa scan dihapus. Sebaliknya, Unggah Daftar Hadir Excel berikutnya mengganti hasil konversi (hasil konversi tetap disimpan sebagai referensi)."
        />
      </CardContent>
    </Card>
  );
}

function Rule({
  number,
  title,
  description,
  control,
}: {
  number: number;
  title: string;
  description: ReactNode;
  control?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-subtle typo-label-s text-fg-brand">
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="typo-label-m text-fg-heading">{title}</p>
        <p className="typo-body-s text-fg-secondary">{description}</p>
      </div>
      {control}
    </div>
  );
}
