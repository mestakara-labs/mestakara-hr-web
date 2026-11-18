"use client";

import { useEffect, useState } from "react";

import { TRANSFER_STATUS } from "../domain/transfer-rules";
import { mutasiModule } from "../mutasi.factory";

/** Nama sinyal browser yang dikirim setiap kali status usulan mutasi berubah. */
const TRANSFERS_CHANGED = "mutasi:transfers-changed";

/**
 * Beri tahu badge & pengingat bahwa status usulan berubah (mis. scan SK diunggah,
 * usulan dibatalkan), supaya angkanya dimuat ulang walau user tidak pindah halaman.
 */
export function notifyTransfersChanged() {
  window.dispatchEvent(new Event(TRANSFERS_CHANGED));
}

/**
 * Jumlah usulan mutasi yang MENUNGGU DOKUMEN (scan SK bertanda tangan belum diunggah).
 * Dipakai untuk badge angka di menu sidebar dan pengingat di halaman Jabatan Karyawan.
 *
 * Angkanya dimuat ulang:
 *   - setiap kali `refreshKey` berubah (mis. alamat halaman), dan
 *   - setiap kali notifyTransfersChanged() dipanggil.
 * Kalau gagal dimuat, angkanya 0 (pengingat cukup tidak tampil).
 * `enabled` false (mis. user tidak boleh membuka Mutasi) = tidak dimuat sama sekali, angkanya 0.
 */
export function usePendingTransferCount(refreshKey?: string, enabled = true): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let isCancelled = false;

    function load() {
      mutasiModule.repository
        .list()
        .then((transfers) => {
          const pending = transfers.filter((transfer) => transfer.status === TRANSFER_STATUS.waiting).length;
          if (!isCancelled) setCount(pending);
        })
        .catch(() => {
          if (!isCancelled) setCount(0);
        });
    }

    load();
    window.addEventListener(TRANSFERS_CHANGED, load);

    return () => {
      isCancelled = true;
      window.removeEventListener(TRANSFERS_CHANGED, load);
    };
  }, [refreshKey, enabled]);

  return enabled ? count : 0;
}
