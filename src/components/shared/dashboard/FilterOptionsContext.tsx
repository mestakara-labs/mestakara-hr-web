"use client";

import { createContext, useContext, type ReactNode } from "react";

import { dashboardModule } from "@/features/dashboard";
import { useLoad } from "@/hooks/useLoad";
import type { FilterOptionsResource } from "@/types/api/dashboard";

const FilterOptionsContext = createContext<FilterOptionsResource | null>(null);

/**
 * Pilihan filter grafik (sub unit, bidang, segmen, ...) diambil SEKALI untuk satu halaman
 * (dashboardModule.repository.getFilterOptions), lalu dipakai semua dialog filter di dalamnya.
 *
 *   <FilterOptionsProvider> ...halaman dashboard / analitik... </FilterOptionsProvider>
 */
export function FilterOptionsProvider({ children }: { children: ReactNode }) {
  const { data } = useLoad(() => dashboardModule.repository.getFilterOptions(), []);
  return <FilterOptionsContext.Provider value={data}>{children}</FilterOptionsContext.Provider>;
}

/** Pilihan filter; null selama belum termuat. */
export function useFilterOptions(): FilterOptionsResource | null {
  return useContext(FilterOptionsContext);
}
