"use client";

import { useState } from "react";
import { Maximize2 } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { cn } from "cn";

import { LocationMap } from "./index";
import { MapDialog, type MapDialogProps } from "./MapDialog";
import type { MapCircle, MapPin, MapPoint } from "./map-types";

interface MapPreviewProps {
  circles?: MapCircle[];
  pins?: MapPin[];
  /** Tinggi peta kecil (kelas Tailwind), mis. "h-64" */
  className?: string;
  defaultCenter?: MapPoint;
  ariaLabel?: string;
  onCircleClick?: (id: string) => void;
  /** Isi pop up peta besar (judul, keterangan, informasi, tombol). Titik & lingkarannya sama dengan peta kecil. */
  expand: Omit<MapDialogProps, "open" | "onClose" | "circles" | "pins">;
  /** Tulisan tombol; bawaan "Perbesar Peta" (mis. "Layar Penuh" di kartu peta besar) */
  expandLabel?: string;
}

/**
 * PRATINJAU PETA + tombol "Perbesar Peta" di kanan bawah (desain v2, pola bersama B.4):
 *
 *   ┌─────────────────────────────── [Jalan|Satelit] ┐
 *   │            ◯ Blok Teh 12                        │
 *   │                              [⤢ Perbesar Peta] │
 *   └────────────────────────────────────────────────┘
 *
 * Tombol membuka MapDialog (960 px) dengan titik yang sama. Untuk MEMILIH titik di form, pakai MapPickerDialog.
 */
export function MapPreview({
  circles = [],
  pins = [],
  className = "h-64",
  defaultCenter,
  ariaLabel,
  onCircleClick,
  expand,
  expandLabel = "Perbesar Peta",
}: MapPreviewProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <LocationMap
        className={cn("rounded-lg border border-border", className)}
        circles={circles}
        pins={pins}
        defaultCenter={defaultCenter}
        ariaLabel={ariaLabel}
        onCircleClick={onCircleClick}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="absolute right-3 bottom-3 z-10 bg-surface shadow-sm"
        onClick={() => setOpen(true)}
      >
        <Maximize2 />
        {expandLabel}
      </Button>

      <MapDialog
        {...expand}
        open={open}
        onClose={() => setOpen(false)}
        circles={circles}
        pins={pins}
        onCircleClick={expand.onCircleClick ?? onCircleClick}
      />
    </div>
  );
}
