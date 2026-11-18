/**
 * PETA LOKASI (ArcGIS). Komponen peta dimuat hanya di browser — impor lewat file ini.
 *
 *   <LocationMap className="h-96" circles={[{ id, latitude, longitude, radius_m, label }]} />
 */
"use client";

import dynamic from "next/dynamic";

export type { MapCircle, MapPin, MapPoint } from "./map-types";

/** Peta ArcGIS (lihat LocationMap.tsx). Tidak dirender di server karena SDK-nya butuh `window`. */
export const LocationMap = dynamic(() => import("./LocationMap").then((module) => module.LocationMap), {
  ssr: false,
  loading: () => <div className="h-80 animate-pulse rounded-lg bg-muted" />,
});
