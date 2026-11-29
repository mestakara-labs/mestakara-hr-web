"use client";

import { useEffect, useState } from "react";

import { currentPeriod, toPeriodParam } from "@/lib/period-rules";

import { absenBertandaModule } from "../absen-bertanda.factory";

/**
 * Jumlah absen bertanda BULAN INI yang belum ditinjau (Perlu Ditinjau + Menunggu Atasan).
 * Dipakai untuk angka di menu sidebar "Rekap Daftar Hadir".
 *
 * Angkanya dimuat ulang setiap kali `refreshKey` berubah (mis. alamat halaman).
 * Kalau gagal dimuat, angkanya 0 (angka di menu cukup tidak tampil).
 * `enabled` false (mis. user tidak boleh membuka halamannya) = tidak dimuat sama sekali, angkanya 0.
 */
export function useUnreviewedFlaggedCount(refreshKey?: string, enabled = true): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let isCancelled = false;

    absenBertandaModule.repository
      .summary(toPeriodParam(currentPeriod()))
      .then((summary) => {
        if (!isCancelled) setCount(summary.unreviewed);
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
