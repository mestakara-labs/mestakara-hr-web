"use client";

import { useState } from "react";
import { Check, ClipboardPaste, LocateFixed } from "lucide-react";
import { Button } from "@mestakara/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@mestakara/ui/dialog";
import { Input } from "@mestakara/ui/input";
import { Spinner } from "@mestakara/ui/spinner";

import { COORDINATE_EXAMPLE, isValidLatitude, isValidLongitude, parseCoordinates } from "@/lib/coordinates";

import { TextField } from "../FormFields";
import { LocationMap } from "./index";
import type { MapPoint } from "./map-types";
import { useDeviceLocation } from "./useDeviceLocation";

/** Titik + radius yang dipilih di pop up. */
export interface PickedLocation extends MapPoint {
  radius_m: number;
}

interface MapPickerDialogProps {
  open: boolean;
  onClose: () => void;
  /** Titik saat pop up dibuka; null = belum ada titik (peta mulai di `defaultCenter`) */
  value: PickedLocation | null;
  /** Dipanggil saat "Gunakan Titik Ini" diklik */
  onApply: (location: PickedLocation) => void;
  /** Radius awal bila belum ada titik */
  defaultRadius?: number;
  /** Pusat peta bila belum ada titik */
  defaultCenter?: MapPoint;
  /** Saran radius di bawah isian Radius */
  radiusNote?: string;
  /** Batas radius yang diterima (meter) */
  radiusMin?: number;
  radiusMax?: number;
}

/**
 * POP UP "ATUR TITIK LOKASI DI PETA" (desain v2, form Tambah/Edit Lokasi Absen):
 *
 *   ┌ Atur Titik Lokasi di Peta ─────────────────────────────── × ┐
 *   │ Geser pin atau klik peta untuk memindahkan titik.            │
 *   │ [Tempel koordinat, mis. -7.192815, 107.540122 ] [Terapkan]   │
 *   │ ┌──────────────────────────────────────── [Jalan|Satelit] ┐  │
 *   │ │                 ◯ Titik lokasi · radius 150 m            │  │
 *   │ └──────────────────────────────────────────────────────────┘  │
 *   │ Latitude *        Longitude *        Radius (meter) *         │
 *   │ [⌖ Gunakan Lokasi Saya]               [Batal] [✓ Gunakan Titik Ini]│
 *   └──────────────────────────────────────────────────────────────┘
 *
 * Tidak ada pencarian alamat (keputusan pemilik): titik dipilih lewat peta, tempel koordinat, atau GPS perangkat.
 * Isian di dalam pop up baru berlaku setelah "Gunakan Titik Ini"; Batal membuang perubahan.
 */
export function MapPickerDialog(props: MapPickerDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(isOpen) => !isOpen && props.onClose()}>
      <DialogContent
        className="max-h-[92vh] overflow-y-auto sm:max-w-[60rem]"
        // Klik di peta tidak boleh menutup pop up.
        onInteractOutside={(event) => event.preventDefault()}
      >
        {/* Isinya dibuat ulang setiap kali pop up dibuka, jadi selalu mulai dari `value` terbaru. */}
        {props.open && <PickerBody {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function PickerBody({
  onClose,
  value,
  onApply,
  defaultRadius = 150,
  defaultCenter,
  radiusNote = "Disarankan 50–300 m.",
  radiusMin = 10,
  radiusMax = 2000,
}: MapPickerDialogProps) {
  const [latitude, setLatitude] = useState(value ? String(value.latitude) : "");
  const [longitude, setLongitude] = useState(value ? String(value.longitude) : "");
  const [radius, setRadius] = useState(String(value?.radius_m ?? defaultRadius));
  const [pasteText, setPasteText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const device = useDeviceLocation();

  const lat = Number(latitude);
  const lng = Number(longitude);
  const radiusNumber = Number(radius);
  const hasPoint = latitude !== "" && longitude !== "" && isValidLatitude(lat) && isValidLongitude(lng);
  const radiusValid = Number.isInteger(radiusNumber) && radiusNumber >= radiusMin && radiusNumber <= radiusMax;

  function setPoint(point: MapPoint) {
    setLatitude(String(point.latitude));
    setLongitude(String(point.longitude));
    setError(null);
  }

  function applyPaste() {
    const point = parseCoordinates(pasteText);
    if (!point) {
      setError(`Format koordinat tidak dikenali. Contoh: ${COORDINATE_EXAMPLE}`);
      return;
    }
    setPoint(point);
    setPasteText("");
  }

  function apply() {
    if (!hasPoint) {
      setError("Tentukan titik lokasi dulu: klik peta, tempel koordinat, atau gunakan lokasi perangkat.");
      return;
    }
    if (!radiusValid) {
      setError(`Radius harus bilangan bulat ${radiusMin}–${radiusMax} meter.`);
      return;
    }
    onApply({ latitude: lat, longitude: lng, radius_m: radiusNumber });
    onClose();
  }

  const message = error ?? device.error;

  return (
    <>
      <DialogHeader>
        <DialogTitle>Atur Titik Lokasi di Peta</DialogTitle>
        <DialogDescription>Geser pin atau klik peta untuk memindahkan titik. Lingkaran = radius absen.</DialogDescription>
      </DialogHeader>

      <div className="flex gap-2">
        <Input
          aria-label="Tempel koordinat"
          value={pasteText}
          onChange={(event) => setPasteText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              applyPaste();
            }
          }}
          placeholder={`Tempel koordinat, mis. ${COORDINATE_EXAMPLE}`}
        />
        <Button type="button" variant="outline" onClick={applyPaste} disabled={!pasteText.trim()}>
          <ClipboardPaste />
          Terapkan
        </Button>
      </div>

      <LocationMap
        className="h-[26rem] rounded-lg border border-border"
        editable
        onPick={setPoint}
        defaultCenter={defaultCenter}
        circles={
          hasPoint
            ? [
                {
                  id: "picked",
                  latitude: lat,
                  longitude: lng,
                  radius_m: radiusValid ? radiusNumber : 0,
                  label: radiusValid ? `Titik lokasi · radius ${radiusNumber} m` : "Titik lokasi",
                },
              ]
            : []
        }
        ariaLabel="Peta untuk memilih titik lokasi"
      />

      <div className="grid gap-4 md:grid-cols-3">
        <TextField
          id="picker-latitude"
          label="Latitude"
          required
          value={latitude}
          onChange={(text) => setLatitude(text.replace(",", "."))}
        />
        <TextField
          id="picker-longitude"
          label="Longitude"
          required
          value={longitude}
          onChange={(text) => setLongitude(text.replace(",", "."))}
        />
        <TextField
          id="picker-radius"
          label="Radius (meter)"
          required
          value={radius}
          onChange={(text) => setRadius(text.replace(/\D/g, ""))}
          note={radiusNote}
        />
      </div>

      {message && <p className="typo-body-s text-fg-danger">{message}</p>}

      <DialogFooter className="sm:justify-between">
        <Button type="button" variant="outline" onClick={() => device.locate(setPoint)} disabled={device.locating}>
          {device.locating ? <Spinner /> : <LocateFixed />}
          Gunakan Lokasi Saya
        </Button>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="button" onClick={apply}>
            <Check />
            Gunakan Titik Ini
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}
