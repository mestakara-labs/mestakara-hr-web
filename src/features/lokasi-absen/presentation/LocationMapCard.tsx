"use client";

import { useState } from "react";
import { Info, Maximize2 } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";

import { LocationMap } from "@/components/shared/map";
import { MapDialog, type MapLegendItem } from "@/components/shared/map/MapDialog";

import type { AttendanceLocationResource } from "../domain/attendance-location";
import { toCircles } from "./location-map-items";

interface LocationMapCardProps {
  /** Lokasi yang lolos saringan tabel (yang digambar di peta) */
  shown: AttendanceLocationResource[];
  /** Jumlah semua lokasi, untuk keterangan "Menampilkan 6 dari 16 lokasi" */
  total: number;
  /** Klik lingkaran: buka pop up lokasi itu */
  onOpenLocation: (location: AttendanceLocationResource) => void;
}

const LEGEND: MapLegendItem[] = [
  { tone: "brand", label: "Aktif" },
  { tone: "inactive", label: "Nonaktif" },
];

/**
 * KARTU "PETA LOKASI ABSEN" di atas tabel (desain v2):
 *
 *   ┌ Peta Lokasi Absen                          ● Aktif ● Nonaktif ○ Radius  [⤢ Layar Penuh] ┐
 *   │ Semua titik lokasi beserta radiusnya. Klik lingkaran untuk membuka detail lokasi.        │
 *   │ [ peta: lingkaran semua lokasi yang lolos saringan tabel ]                               │
 *   │ ⓘ Menampilkan 6 dari 16 lokasi sesuai saringan tabel.                                    │
 *   └──────────────────────────────────────────────────────────────────────────────────────────┘
 */
export function LocationMapCard({ shown, total, onOpenLocation }: LocationMapCardProps) {
  const [fullScreen, setFullScreen] = useState(false);
  const circles = toCircles(shown);

  function openById(id: string) {
    const location = shown.find((item) => item.id === id);
    if (!location) return;
    setFullScreen(false);
    onOpenLocation(location);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Peta Lokasi Absen</CardTitle>
        <CardDescription>
          Semua titik lokasi beserta radiusnya. Klik lingkaran untuk membuka detail lokasi di peta yang lebih besar.
        </CardDescription>
        <CardAction className="flex flex-wrap items-center gap-3">
          <span className="hidden items-center gap-3 typo-body-s text-fg-secondary md:flex">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" /> Aktif
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-border-strong" /> Nonaktif
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full border border-success" /> Radius absen
            </span>
          </span>
          <Button variant="outline" size="sm" onClick={() => setFullScreen(true)}>
            <Maximize2 />
            Layar Penuh
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <LocationMap className="h-[26rem]" circles={circles} onCircleClick={openById} ariaLabel="Peta semua lokasi absen" />
        <p className="flex items-center gap-1.5 typo-body-s text-fg-tertiary">
          <Info className="size-3.5" />
          Menampilkan {shown.length} dari {total} lokasi sesuai saringan tabel.
          {shown.length > 1 && " Perbesar peta untuk melihat lokasi yang berdekatan."}
        </p>
      </CardContent>

      <MapDialog
        open={fullScreen}
        onClose={() => setFullScreen(false)}
        title="Peta Lokasi Absen"
        description={`${shown.length} lokasi sesuai saringan tabel. Klik lingkaran untuk membuka lokasinya.`}
        circles={circles}
        legend={LEGEND}
        onCircleClick={openById}
      />
    </Card>
  );
}
