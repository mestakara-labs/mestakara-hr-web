"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FingerprintPattern } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@mestakara/ui/tabs";

import { PageHeader } from "@/components/shared/PageHeader";

import { CONVERSION_WIZARD_URL } from "../domain/fingerprint-rules";

import { ConversionHistoryTab } from "./ConversionHistoryTab";
import { MachineIdMappingTab } from "./MachineIdMappingTab";
import { SampleDownloadButton } from "./SampleDownloadButton";

/** Isi alamat ?tab= untuk tab Pemetaan ID Mesin; tanpa tab = Riwayat Konversi. */
const MAPPING_TAB = "pemetaan";

/**
 * Halaman KONVERSI FINGER PRINT (menu Kehadiran, desain v2 30 Nov 2026):
 *
 *   Konversi Finger Print                       [Unduh Contoh File] [Konversi File Baru]
 *   Ubah file ekspor mesin finger print menjadi template Daftar Hadir ...
 *   [ Riwayat Konversi ] [ Pemetaan ID Mesin ]                 ← tab (?tab=pemetaan)
 *   Riwayat Konversi  : kartu ringkasan, periode, tabel konversi (Lanjutkan / Lihat / ⋮)
 *   Pemetaan ID Mesin : pasangan ID mesin -> karyawan yang dibuat manual (Ubah / Lepas / Abaikan)
 *
 * "Konversi File Baru" membuka wizard 4 langkah (ConversionWizardPage).
 */
export function KonversiFingerPrintPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams.get("tab") === MAPPING_TAB ? MAPPING_TAB : "riwayat";

  /** Pindah tab: simpan di alamat supaya tombol Back & link langsung membuka tab yang sama. */
  function changeTab(value: string) {
    router.replace(value === MAPPING_TAB ? `${pathname}?tab=${MAPPING_TAB}` : pathname, { scroll: false });
  }

  return (
    <>
      <PageHeader
        title="Konversi Finger Print"
        description="Ubah file ekspor mesin finger print menjadi template Daftar Hadir periode terpilih, lalu terapkan ke Unggah Absensi."
        action={
          <div className="flex flex-wrap gap-2">
            <SampleDownloadButton />
            <Button asChild>
              <Link href={CONVERSION_WIZARD_URL}>
                <FingerprintPattern />
                Konversi File Baru
              </Link>
            </Button>
          </div>
        }
      />

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList variant="line" className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="riwayat">Riwayat Konversi</TabsTrigger>
          <TabsTrigger value={MAPPING_TAB}>Pemetaan ID Mesin</TabsTrigger>
        </TabsList>

        <TabsContent value="riwayat" className="flex flex-col gap-5 pt-5">
          <ConversionHistoryTab />
        </TabsContent>
        <TabsContent value={MAPPING_TAB} className="flex flex-col gap-5 pt-5">
          <MachineIdMappingTab
            freshCount={Number(searchParams.get("baru")) || 0}
            freshConversionId={searchParams.get("konversi")}
          />
        </TabsContent>
      </Tabs>
    </>
  );
}
