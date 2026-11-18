"use client";

import { useEffect, useState } from "react";

import { dashboardModule } from "@/features/dashboard";
import { countActiveFilters, appendFilters, type WidgetFilters } from "@/lib/dashboard-filters";
import { ApiError } from "@/lib/http-client";
import { defaultRange, isDefaultRange, rangeToParams, type PeriodRange } from "@/lib/period-range";
import type { DashboardWidget } from "@/types/api/dashboard";

/** Hasil pengambilan terakhir, beserta kuncinya (supaya ketahuan masih sesuai pilihan atau belum). */
interface Fetched {
  /** Kunci pilihan, mis. "payroll.trend?from=2026-01-01&to=2026-11-16". */
  requestKey: string;
  widget: DashboardWidget | null;
  error: string | null;
}

/**
 * PERIODE & FILTER SATU KARTU DASHBOARD. Setiap kartu berdiri sendiri:
 *
 *   const card = useDashboardWidget("payroll.trend", widgets["payroll.trend"]);
 *   card.widget      -> data yang ditampilkan
 *   card.setRange()  -> ganti periode kartu ini saja
 *   card.setFilters()-> ganti filter kartu ini saja
 *
 * Selama pilihan masih bawaan (awal tahun s.d. hari ini, tanpa filter), data diambil dari `initial`
 * (hasil dashboardModule.repository.get sekali untuk semua kartu). Begitu diubah, HANYA kartu ini yang diambil
 * ulang lewat dashboardModule.repository.getWidget(key, query). Data lama tetap tampil selama data baru dimuat.
 *
 * `defaultGroupBy`: untuk grafik yang punya pilihan "Lihat per" (mis. per Bidang / Sub Unit).
 */
export function useDashboardWidget(key: string, initial: DashboardWidget | undefined, defaultGroupBy?: string) {
  const [range, setRange] = useState<PeriodRange>(() => defaultRange());
  const [filters, setFilters] = useState<WidgetFilters>({});
  const [groupBy, setGroupBy] = useState(defaultGroupBy);
  const [fetched, setFetched] = useState<Fetched | null>(null);

  const isDefault = isDefaultRange(range) && countActiveFilters(filters) === 0 && groupBy === defaultGroupBy;

  // null = cukup pakai `initial`; selain itu kunci pilihan (`${key}?${query}`) untuk mengambil kartu ini saja.
  let queryText: string | null = null;
  if (!isDefault || !initial) {
    const query = new URLSearchParams(rangeToParams(range));
    appendFilters(query, filters);
    if (groupBy) query.set("group_by", groupBy);
    queryText = query.toString();
  }
  const requestKey = queryText === null ? null : `${key}?${queryText}`;

  useEffect(() => {
    if (queryText === null || requestKey === null) return;
    // Kalau pilihan sudah berganti lagi sebelum hasilnya datang, hasil lama diabaikan.
    let isCancelled = false;

    dashboardModule.repository
      .getWidget(key, new URLSearchParams(queryText))
      .then((widget) => {
        if (!isCancelled) setFetched({ requestKey, widget, error: null });
      })
      .catch((error) => {
        const message = error instanceof ApiError ? error.message : "Data gagal dimuat.";
        if (!isCancelled) setFetched({ requestKey, widget: null, error: message });
      });

    return () => {
      isCancelled = true;
    };
  }, [key, queryText, requestKey]);

  const isLoaded = requestKey === null || fetched?.requestKey === requestKey;

  // Data yang ditampilkan:
  //   pilihan bawaan          -> initial
  //   hasil pilihan ini ada   -> hasil itu
  //   masih memuat            -> data sebelumnya (hasil lama, atau initial)
  let widget: DashboardWidget | null;
  if (requestKey === null) widget = initial ?? null;
  else if (isLoaded) widget = fetched?.widget ?? null;
  else widget = fetched?.widget ?? initial ?? null;

  /** Kembali ke bawaan: awal tahun s.d. hari ini, tanpa filter. */
  function reset() {
    setRange(defaultRange());
    setFilters({});
    setGroupBy(defaultGroupBy);
  }

  return {
    widget,
    loading: !isLoaded,
    error: isLoaded && requestKey !== null ? (fetched?.error ?? null) : null,
    range,
    setRange,
    filters,
    setFilters,
    groupBy,
    setGroupBy,
    isDefault,
    reset,
  };
}
