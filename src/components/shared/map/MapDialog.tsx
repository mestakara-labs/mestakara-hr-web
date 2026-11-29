"use client";

import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { cn } from "cn";

import { LocationMap } from "./index";
import type { MapCircle, MapPin, MapPoint } from "./map-types";

/** Warna titik keterangan peta, sama dengan warna pin (map-types.ts) & lingkaran lokasi. */
export type MapLegendTone = "brand" | "danger" | "info" | "inactive";

const LEGEND_DOT: Record<MapLegendTone, string> = {
  brand: "bg-success",
  danger: "bg-danger",
  info: "bg-info",
  inactive: "bg-border-strong",
};

/** Satu keterangan di bawah peta, mis. { tone: "danger", label: "Absen di luar area (bulan ini)" }. */
export interface MapLegendItem {
  tone: MapLegendTone;
  label: string;
}

/** Satu informasi di bawah peta, mis. { label: "Radius", value: "150 m" }. */
export interface MapFact {
  label: string;
  value: ReactNode;
}

export interface MapDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  circles?: MapCircle[];
  pins?: MapPin[];
  /** Keterangan warna titik di bawah peta */
  legend?: MapLegendItem[];
  /** Catatan kecil di kanan keterangan, mis. "Pin = contoh titik absen anggota terbaru" */
  legendNote?: string;
  /** Informasi lokasi (grid 4 kolom), mis. koordinat, radius, status */
  facts?: MapFact[];
  /** Titik untuk tombol "Buka di Google Maps"; kosong = tombolnya tidak tampil */
  googleMapsPoint?: MapPoint;
  /** Tombol tambahan di kanan bawah, setelah "Tutup", mis. "Atur Lokasi" */
  actions?: ReactNode;
  /** Klik lingkaran di peta besar (mis. membuka detail lokasi) */
  onCircleClick?: (id: string) => void;
}

/**
 * POP UP PETA BESAR (960 px) yang dibuka tombol "Perbesar Peta" (desain v2, pola bersama B.4):
 *
 *   ┌ Lokasi Absen · House Keeping Gunung Mas ──────────────── × ┐
 *   │ Glamping Gunung Mas · lokasi tempat anggota boleh absen    │
 *   │ ┌──────────────────────────────────────── [Jalan|Satelit] ┐│
 *   │ │                 ◯ Glamping Gunung Mas                    ││  peta besar
 *   │ └──────────────────────────────────────────────────────────┘│
 *   │ ● Absen dalam area  ● Di luar area      Pin = contoh titik │  keterangan
 *   │ Koordinat        Radius        Anggota Casual   Status      │  informasi
 *   │ -6.70, 106.97    150 m         3 dari 4 orang   Aktif       │
 *   │ [↗ Buka di Google Maps]                  [Tutup] [Atur Lokasi]│
 *   └────────────────────────────────────────────────────────────┘
 */
export function MapDialog({
  open,
  onClose,
  title,
  description,
  circles = [],
  pins = [],
  legend,
  legendNote,
  facts,
  googleMapsPoint,
  actions,
  onCircleClick,
}: MapDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[60rem]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <LocationMap
          className="h-[28rem] rounded-lg border border-border"
          circles={circles}
          pins={pins}
          onCircleClick={onCircleClick}
          ariaLabel={`Peta ${title}`}
        />

        {(legend?.length || legendNote) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 typo-body-s text-fg-secondary">
            {legend?.map((item) => (
              <span key={item.label} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", LEGEND_DOT[item.tone])} />
                {item.label}
              </span>
            ))}
            {legendNote && <span className="ml-auto text-fg-tertiary">{legendNote}</span>}
          </div>
        )}

        {facts && facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 md:grid-cols-4">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-0.5">
                <dt className="typo-body-s text-fg-tertiary">{fact.label}</dt>
                <dd className="typo-body-m text-fg-heading">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <DialogFooter className="sm:justify-between">
          {googleMapsPoint ? (
            <Button variant="outline" asChild>
              <a href={googleMapsUrl(googleMapsPoint)} target="_blank" rel="noopener noreferrer">
                <ExternalLink />
                Buka di Google Maps
              </a>
            </Button>
          ) : (
            <span />
          )}
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="outline" onClick={onClose}>
              Tutup
            </Button>
            {actions}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Alamat Google Maps untuk satu titik. */
export function googleMapsUrl(point: MapPoint): string {
  return `https://www.google.com/maps?q=${point.latitude},${point.longitude}`;
}
