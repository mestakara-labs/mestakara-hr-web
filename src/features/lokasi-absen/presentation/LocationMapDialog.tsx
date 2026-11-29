"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Button } from "@mestakara/ui/button";

import { MapDialog } from "@/components/shared/map/MapDialog";
import { useLoad } from "@/hooks/useLoad";
import { formatDate } from "@/lib/date";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { formatCoordinates } from "../domain/attendance-location-rules";
import { lokasiAbsenModule } from "../lokasi-absen.factory";
import { nearbyLocations, toCircles, toEventPins } from "./location-map-items";

interface LocationMapDialogProps {
  /** Lokasi yang dibuka (dari daftar); null = pop up tertutup */
  location: AttendanceLocationResource | null;
  /** Semua lokasi, supaya lokasi lain di dekatnya ikut tergambar */
  allLocations: AttendanceLocationResource[];
  /** Alamat form edit lokasi */
  editHref: (location: AttendanceLocationResource) => string;
  onClose: () => void;
}

/**
 * POP UP "LIHAT DI PETA" satu lokasi (desain v2 "Dialog/Kebun Kertamanah – Blok Teh 12"):
 *
 *   ┌ Kebun Kertamanah – Blok Teh 12 ──────────────────────── × ┐
 *   │ Kebun Kertamanah · Titik kumpul pemetik                    │
 *   │ [ peta: lokasi ini + lokasi lain di dekatnya + pin absen ] │
 *   │ ● Absen dalam area  ● Di luar area   Pin = contoh absen    │
 *   │ Koordinat  Radius  Regu Terhubung  Status                  │
 *   │ Absen Bulan Ini  Di Luar Area  Terakhir Diubah  Keterangan │
 *   │ [↗ Buka di Google Maps]              [Tutup] [✎ Edit Lokasi]│
 *   └────────────────────────────────────────────────────────────┘
 *
 * Pin absen terbaru diambil dari detail lokasi (`recent_events`); selama belum ada, peta tanpa pin.
 */
export function LocationMapDialog({ location, allLocations, editHref, onClose }: LocationMapDialogProps) {
  const locationId = location?.id ?? null;
  const detail = useLoad(
    () => (locationId ? lokasiAbsenModule.repository.get(locationId) : Promise.resolve(null)),
    [locationId],
  );

  if (!location) return null;
  const shown = detail.data?.id === location.id ? detail.data : location;
  const outside = shown.outside_area_this_month;

  return (
    <MapDialog
      open
      onClose={onClose}
      title={shown.name}
      description={[shown.sub_unit?.name, shown.notes].filter(Boolean).join(" · ") || undefined}
      // Lokasi ini + lokasi lain dalam 3 km (peta menyesuaikan diri ke semua titik yang digambar).
      circles={toCircles([shown, ...nearbyLocations(shown, allLocations)])}
      pins={toEventPins(shown)}
      legend={[
        { tone: "info", label: "Absen dalam area" },
        { tone: "danger", label: "Absen di luar area (bulan ini)" },
      ]}
      legendNote={shown.recent_events?.length ? "Pin = contoh titik absen terbaru" : undefined}
      googleMapsPoint={shown}
      facts={[
        { label: "Koordinat", value: formatCoordinates(shown.latitude, shown.longitude) },
        { label: "Radius", value: `${shown.radius_m} m` },
        { label: "Regu Terhubung", value: shown.work_groups.map((group) => group.name).join(", ") || "Belum ada regu" },
        {
          label: "Status",
          value: <Badge variant={shown.is_active ? "success" : "neutral"}>{shown.is_active ? "Aktif" : "Nonaktif"}</Badge>,
        },
        { label: "Absen Bulan Ini", value: shown.events_this_month?.toLocaleString("id-ID") ?? "-" },
        {
          label: "Di Luar Area",
          value: outside ? (
            <span className={shown.review_reasons?.includes("outside_over_threshold") ? "text-fg-danger" : undefined}>
              {(outside.count ?? 0).toLocaleString("id-ID")} ({(outside.rate ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%)
            </span>
          ) : (
            "-"
          ),
        },
        {
          label: "Terakhir Diubah",
          value: shown.updated_at
            ? `${formatDate(shown.updated_at.slice(0, 10))}${shown.updated_by ? ` oleh ${shown.updated_by}` : ""}`
            : "-",
        },
        { label: "Keterangan", value: shown.notes || "-" },
      ]}
      actions={
        <Button asChild>
          <Link href={editHref(shown)}>
            <Pencil />
            Edit Lokasi
          </Link>
        </Button>
      }
    />
  );
}
