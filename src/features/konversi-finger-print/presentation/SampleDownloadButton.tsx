"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { toast } from "@mestakara/ui/sonner";
import { Spinner } from "@mestakara/ui/spinner";

import { konversiFingerPrintModule } from "../konversi-finger-print.factory";

import { errorMessageOf } from "./conversion-error";

/**
 * Tombol UNDUH CONTOH FILE ekspor mesin ("Daftar Catatan"), dengan tanda memuat:
 *
 *   [⤓ Unduh Contoh File]  ->  [◌ Mengunduh...]
 */
export function SampleDownloadButton() {
  const [downloading, setDownloading] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      toast.success(`${await konversiFingerPrintModule.conversions.downloadSample()} berhasil diunduh`);
    } catch (error) {
      toast.error(errorMessageOf(error));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Button variant="outline" onClick={download} disabled={downloading}>
      {downloading ? <Spinner /> : <Download />}
      {downloading ? "Mengunduh..." : "Unduh Contoh File"}
    </Button>
  );
}
