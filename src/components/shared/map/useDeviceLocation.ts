"use client";

import { useState } from "react";

import type { MapPoint } from "./map-types";

/**
 * Baca LOKASI PERANGKAT (GPS browser) untuk tombol "Gunakan Lokasi Saya".
 *
 *   const { locate, locating, error } = useDeviceLocation();
 *   locate((point) => setPoint(point));
 *
 * Koordinat dibulatkan 6 angka di belakang koma (± 10 cm), sama dengan isian form.
 */
export function useDeviceLocation() {
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function locate(onFound: (point: MapPoint) => void) {
    if (!navigator.geolocation) {
      setError("Browser ini tidak mendukung lokasi.");
      return;
    }
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onFound({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setLocating(false);
        setError("Lokasi perangkat tidak bisa dibaca. Izinkan akses lokasi di browser, atau tempel koordinat.");
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return { locate, locating, error, clearError: () => setError(null) };
}
