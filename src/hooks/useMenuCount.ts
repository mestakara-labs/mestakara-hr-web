"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Angka badge menu sidebar (data yang perlu ditindaklanjuti), mis. pengajuan Menunggu Verifikasi.
 *
 *   const pending = useMenuCount(() => repo.list({ status: ["pending_hr"], per_page: 1 }).then((p) => p.meta.total), pathname, can(...));
 *
 * - Dimuat ulang setiap `refreshKey` berubah (mis. alamat halaman), supaya angka ikut turun setelah ditindak.
 * - Gagal dimuat = 0 (badge cukup tidak tampil).
 * - `enabled` false (user tidak boleh membuka halamannya) = tidak dimuat sama sekali, angkanya 0.
 */
export function useMenuCount(load: () => Promise<number>, refreshKey?: string, enabled = true): number {
  const [count, setCount] = useState(0);
  // Fungsi pemuat terbaru tanpa memicu ulang efek setiap render.
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  useEffect(() => {
    if (!enabled) return;
    let isCancelled = false;

    loadRef
      .current()
      .then((value) => {
        if (!isCancelled) setCount(Number.isFinite(value) ? value : 0);
      })
      .catch(() => {
        if (!isCancelled) setCount(0);
      });

    return () => {
      isCancelled = true;
    };
  }, [refreshKey, enabled]);

  return enabled ? count : 0;
}
