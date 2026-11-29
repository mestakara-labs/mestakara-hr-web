/**
 * Ubah lokasi absen menjadi gambar di peta (lingkaran lokasi & pin absen). Tanpa React.
 */
import type { MapCircle, MapPin } from "@/components/shared/map/map-types";

import type { AttendanceLocationResource } from "../domain/attendance-location";

/** Nama pendek di atas titik: "Kebun Kertamanah – Blok Teh 12" -> "Blok Teh 12". */
export function shortLocationName(name: string): string {
  return name.split("–").pop()?.trim() || name;
}

/** Satu lingkaran per lokasi; lokasi nonaktif digambar abu-abu. */
export function toCircles(locations: AttendanceLocationResource[]): MapCircle[] {
  return locations.map((location) => ({
    id: location.id,
    latitude: location.latitude,
    longitude: location.longitude,
    radius_m: location.radius_m,
    label: shortLocationName(location.name),
    inactive: !location.is_active,
  }));
}

/** Pin contoh absen terbaru: biru = di dalam area, merah = di luar area. */
export function toEventPins(location: AttendanceLocationResource): MapPin[] {
  return (location.recent_events ?? []).map((event, index) => ({
    id: `${location.id}-event-${index}`,
    latitude: event.latitude,
    longitude: event.longitude,
    tone: event.inside ? "info" : "danger",
  }));
}

/** Jarak lurus dua titik dalam meter (rumus haversine). */
export function distanceMeters(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }): number {
  const earthRadius = 6_371_000;
  const toRadian = (degree: number) => (degree * Math.PI) / 180;
  const deltaLatitude = toRadian(b.latitude - a.latitude);
  const deltaLongitude = toRadian(b.longitude - a.longitude);
  const h =
    Math.sin(deltaLatitude / 2) ** 2 +
    Math.cos(toRadian(a.latitude)) * Math.cos(toRadian(b.latitude)) * Math.sin(deltaLongitude / 2) ** 2;
  return 2 * earthRadius * Math.asin(Math.sqrt(h));
}

/** Lokasi lain dalam jarak `maxMeters` dari `target` (bawaan 3 km), untuk konteks di peta satu lokasi. */
export function nearbyLocations(
  target: AttendanceLocationResource,
  all: AttendanceLocationResource[],
  maxMeters = 3000,
): AttendanceLocationResource[] {
  return all.filter((item) => item.id !== target.id && distanceMeters(target, item) <= maxMeters);
}
