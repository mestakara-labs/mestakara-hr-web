"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "cn";
// Hanya TIPE dari @arcgis/core (dihapus saat kompilasi). Kode SDK-nya dimuat dari CDN, lihat `loadArcgis()`.
import type { ArcgisImportModules } from "@arcgis/core/arcgisGlobal";

import type { MapCircle, MapPin, MapPoint } from "./map-types";

/**
 * PETA ArcGIS (ArcGIS Maps SDK for JavaScript, `@arcgis/core`) untuk lokasi absen.
 *
 *   ┌───────────────────────────────── [Jalan | Satelit] ┐
 *   │        ◯ Blok Teh 12 · 150 m                       │  <- `circles`: titik + radius (meter)
 *   │                       📍                            │  <- `pins`: titik lain, mis. posisi absen
 *   └────────────────────────────────────────────────────┘
 *
 * - `editable` + `onPick`: klik peta atau geser pin untuk memindahkan titik lingkaran PERTAMA (form lokasi).
 * - `onCircleClick`: klik lingkaran (mis. membuka detail lokasi).
 *
 * Peta dasar:
 *   - NEXT_PUBLIC_ARCGIS_API_KEY terisi -> basemap ArcGIS ("arcgis/streets" & "arcgis/imagery").
 *   - Kosong -> OpenStreetMap + citra satelit Esri World Imagery (tanpa key), supaya development tetap jalan.
 *
 * SDK-nya besar, jadi dimuat hanya di browser dan hanya di halaman yang memakai peta.
 * SDK diambil dari CDN resmi Esri (`ARCGIS_CDN`), TIDAK di-bundle: Turbopack macet saat mem-bundle
 * modul @arcgis/core (build tidak pernah selesai), sedangkan tanpa ArcGIS build selesai < 1 menit.
 */
export function LocationMap({
  circles = [],
  pins = [],
  editable = false,
  onPick,
  onCircleClick,
  className,
  defaultCenter = DEFAULT_CENTER,
  ariaLabel = "Peta lokasi absen",
}: {
  circles?: MapCircle[];
  pins?: MapPin[];
  editable?: boolean;
  /** Titik baru hasil klik / geser (hanya saat `editable`) */
  onPick?: (point: MapPoint) => void;
  onCircleClick?: (id: string) => void;
  /** Tinggi diatur lewat className, mis. "h-96" */
  className?: string;
  /** Pusat peta bila belum ada titik apa pun */
  defaultCenter?: MapPoint;
  ariaLabel?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MapEngine | null>(null);
  const [mode, setMode] = useState<"streets" | "imagery">("streets");
  const [error, setError] = useState<string | null>(null);

  // Fungsi terbaru disimpan di ref, supaya peta tidak dibuat ulang setiap render.
  const onPickRef = useRef(onPick);
  const onCircleClickRef = useRef(onCircleClick);
  useEffect(() => {
    onPickRef.current = onPick;
    onCircleClickRef.current = onCircleClick;
  });

  const circlesRef = useRef(circles);
  const pinsRef = useRef(pins);

  // 1. Buat peta sekali.
  useEffect(() => {
    let cancelled = false;
    let engine: MapEngine | null = null;

    createMapEngine(containerRef.current!, defaultCenter, {
      editable,
      onPick: (point) => onPickRef.current?.(point),
      onCircleClick: (id) => onCircleClickRef.current?.(id),
    })
      .then((created) => {
        if (cancelled) {
          created.destroy();
          return;
        }
        engine = created;
        engineRef.current = created;
        created.draw(circlesRef.current, pinsRef.current, true);
      })
      .catch(() => !cancelled && setError("Peta gagal dimuat. Periksa koneksi internet."));

    return () => {
      cancelled = true;
      engine?.destroy();
      engineRef.current = null;
    };
    // Peta dibuat sekali per komponen; perubahan isi ditangani efek di bawah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editable]);

  // 2. Gambar ulang lingkaran & pin setiap kali datanya berubah.
  const drawKey = JSON.stringify([circles, pins]);
  const firstDraw = useRef(true);
  useEffect(() => {
    circlesRef.current = circles;
    pinsRef.current = pins;
    // Arahkan ulang peta hanya saat data pertama datang / jumlah titik berubah, bukan saat titik digeser.
    engineRef.current?.draw(circles, pins, firstDraw.current);
    if (engineRef.current) firstDraw.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawKey]);

  // 3. Ganti peta dasar.
  useEffect(() => {
    engineRef.current?.setBasemap(mode);
  }, [mode]);

  return (
    <div className={cn("relative isolate overflow-hidden rounded-lg border border-border bg-muted", className ?? "h-80")}>
      <div ref={containerRef} className="size-full" role="application" aria-label={ariaLabel} />
      <div className="absolute top-2 right-2 z-10 flex overflow-hidden rounded-md border border-border bg-surface shadow-sm typo-label-s">
        {(["streets", "imagery"] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            className={cn("px-2.5 py-1.5", mode === item ? "bg-brand text-fg-on-brand" : "text-fg-secondary hover:bg-subtle")}
          >
            {item === "streets" ? "Jalan" : "Satelit"}
          </button>
        ))}
      </div>
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted p-4 text-center typo-body-s text-fg-secondary">
          {error}
        </div>
      )}
    </div>
  );
}

/** Kebun Teh Gunung Mas, Puncak — pusat bawaan saat belum ada titik. */
const DEFAULT_CENTER: MapPoint = { latitude: -6.7018, longitude: 106.9753 };

const COLORS = {
  circleFill: [27, 170, 78, 0.16] as [number, number, number, number],
  circleLine: [21, 128, 61, 1] as [number, number, number, number],
  inactiveFill: [120, 113, 108, 0.12] as [number, number, number, number],
  inactiveLine: [120, 113, 108, 1] as [number, number, number, number],
  pin: { brand: [21, 128, 61], danger: [217, 59, 59], info: [37, 99, 235] } as Record<string, [number, number, number]>,
};

interface MapEngine {
  draw(circles: MapCircle[], pins: MapPin[], fit: boolean): void;
  setBasemap(mode: "streets" | "imagery"): void;
  destroy(): void;
}

/**
 * CDN SDK ArcGIS. Versi mayor.minor HARUS sama dengan `@arcgis/core` di package.json (sekarang 5.1.x),
 * supaya tipe yang dipakai di sini cocok dengan kode yang berjalan di browser.
 */
const ARCGIS_CDN = "https://js.arcgis.com/5.1";

interface ArcgisGlobal {
  import<ModuleNames extends (keyof ArcgisImportModules)[]>(
    modules: [...ModuleNames],
  ): Promise<{ [Index in keyof ModuleNames]: ArcgisImportModules[ModuleNames[Index] & keyof ArcgisImportModules] }>;
}

let arcgisLoading: Promise<ArcgisGlobal> | null = null;

/** Pasang CSS tema + `core.js` dari CDN (sekali per halaman), lalu kembalikan `$arcgis`. */
function loadArcgis(): Promise<ArcgisGlobal> {
  const ready = () => (globalThis as { $arcgis?: ArcgisGlobal }).$arcgis;
  if (ready()) return Promise.resolve(ready()!);
  arcgisLoading ??= new Promise<ArcgisGlobal>((resolve, reject) => {
    const css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = `${ARCGIS_CDN}/@arcgis/core/assets/esri/themes/light/main.css`;
    document.head.appendChild(css);

    const script = document.createElement("script");
    script.type = "module";
    script.src = `${ARCGIS_CDN}/core.js`;
    script.onload = () => {
      const arcgis = ready();
      if (arcgis) resolve(arcgis);
      else reject(new Error("SDK ArcGIS termuat, tetapi $arcgis tidak tersedia."));
    };
    script.onerror = () => reject(new Error("SDK ArcGIS gagal dimuat dari CDN."));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    arcgisLoading = null; // boleh dicoba lagi (mis. koneksi kembali)
    throw error;
  });
  return arcgisLoading;
}

/** Muat SDK ArcGIS (dari CDN) lalu buat MapView di `container`. */
async function createMapEngine(
  container: HTMLDivElement,
  center: MapPoint,
  options: { editable: boolean; onPick: (point: MapPoint) => void; onCircleClick: (id: string) => void },
): Promise<MapEngine> {
  const arcgis = await loadArcgis();
  const [esriConfig, ArcGISMap, MapView, Basemap, OpenStreetMapLayer, TileLayer, GraphicsLayer, Graphic, Circle, Point] =
    await arcgis.import([
      "@arcgis/core/config.js",
      "@arcgis/core/Map.js",
      "@arcgis/core/views/MapView.js",
      "@arcgis/core/Basemap.js",
      "@arcgis/core/layers/OpenStreetMapLayer.js",
      "@arcgis/core/layers/TileLayer.js",
      "@arcgis/core/layers/GraphicsLayer.js",
      "@arcgis/core/Graphic.js",
      "@arcgis/core/geometry/Circle.js",
      "@arcgis/core/geometry/Point.js",
    ]);

  const apiKey = process.env.NEXT_PUBLIC_ARCGIS_API_KEY;
  if (apiKey) esriConfig.apiKey = apiKey;

  const basemaps = apiKey
    ? { streets: Basemap.fromId("arcgis/streets"), imagery: Basemap.fromId("arcgis/imagery") }
    : {
        streets: new Basemap({ baseLayers: [new OpenStreetMapLayer()], title: "OpenStreetMap" }),
        imagery: new Basemap({
          baseLayers: [new TileLayer({ url: "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer" })],
          title: "Esri World Imagery",
        }),
      };

  const shapes = new GraphicsLayer();
  const map = new ArcGISMap({ basemap: basemaps.streets ?? undefined, layers: [shapes] });
  const view = new MapView({
    container,
    map,
    center: [center.longitude, center.latitude],
    zoom: 15,
    constraints: { snapToZoom: false },
    ui: { components: ["zoom"] },
  });
  await view.when();

  let current: { circles: MapCircle[]; pins: MapPin[] } = { circles: [], pins: [] };

  function draw(circles: MapCircle[], pins: MapPin[], fit: boolean) {
    current = { circles, pins };
    shapes.removeAll();

    for (const circle of circles) {
      const inactive = circle.inactive === true;
      shapes.add(
        new Graphic({
          geometry: new Circle({
            center: new Point({ longitude: circle.longitude, latitude: circle.latitude }),
            radius: circle.radius_m,
            radiusUnit: "meters",
            geodesic: true,
          }),
          symbol: {
            type: "simple-fill",
            color: inactive ? COLORS.inactiveFill : COLORS.circleFill,
            outline: { color: inactive ? COLORS.inactiveLine : COLORS.circleLine, width: 1.5 },
          },
          attributes: { kind: "circle", id: circle.id },
          popupTemplate: undefined,
        }),
      );
      shapes.add(
        new Graphic({
          geometry: new Point({ longitude: circle.longitude, latitude: circle.latitude }),
          symbol: {
            type: "simple-marker",
            size: options.editable ? 14 : 8,
            color: inactive ? COLORS.inactiveLine : COLORS.circleLine,
            outline: { color: [255, 255, 255, 1], width: 2 },
          },
          attributes: { kind: "center", id: circle.id },
        }),
      );
      if (circle.label) {
        shapes.add(
          new Graphic({
            geometry: new Point({ longitude: circle.longitude, latitude: circle.latitude }),
            symbol: {
              type: "text",
              text: circle.label,
              color: [28, 25, 23, 1],
              haloColor: [255, 255, 255, 1],
              haloSize: 1.5,
              yoffset: -18,
              font: { size: 10, weight: "bold" },
            },
          }),
        );
      }
    }

    for (const pin of pins) {
      shapes.add(
        new Graphic({
          geometry: new Point({ longitude: pin.longitude, latitude: pin.latitude }),
          symbol: {
            type: "simple-marker",
            style: "diamond",
            size: 13,
            color: COLORS.pin[pin.tone ?? "danger"],
            outline: { color: [255, 255, 255, 1], width: 2 },
          },
          attributes: { kind: "pin", id: pin.id },
        }),
      );
    }

    if (!fit) {
      // Titik dipindah lewat tempel koordinat / Lokasi Saya ke luar layar -> geser peta ke titik itu.
      const first = circles[0];
      if (first) {
        const center = new Point({ longitude: first.longitude, latitude: first.latitude });
        if (view.extent && !view.extent.contains(center)) {
          void view.goTo({ center: [first.longitude, first.latitude] }, { animate: false }).catch(() => undefined);
        }
      }
      return;
    }
    const targets = [...circles, ...pins];
    if (targets.length === 1 && circles.length === 0) {
      // Satu pin saja (tanpa lingkaran): perbesar ke titik itu.
      const only = targets[0];
      void view.goTo({ center: [only.longitude, only.latitude], zoom: 16 }, { animate: false }).catch(() => undefined);
    } else if (targets.length >= 1) {
      // Ada lingkaran: muatkan lingkarannya utuh, supaya radius besar (mis. 2 km) tetap terlihat.
      // Muatkan semua titik, lalu mundur sedikit supaya titik & labelnya tidak menempel di tepi peta.
      void view
        .goTo(shapes.graphics.toArray(), { animate: false })
        .then(() => view.goTo({ zoom: view.zoom - 0.7 }, { animate: false }))
        .catch(() => undefined);
    }
  }

  // Klik: pindahkan titik (form) atau buka lingkaran (daftar).
  const handles = [
    view.on("click", async (event) => {
      if (options.editable) {
        const point = view.toMap(event);
        if (point?.latitude != null && point.longitude != null) {
          options.onPick({ latitude: round(point.latitude), longitude: round(point.longitude) });
        }
        return;
      }
      const hit = await view.hitTest(event, { include: [shapes] });
      for (const result of hit.results) {
        if (result.type === "graphic" && result.graphic.attributes?.kind === "circle") {
          options.onCircleClick(String(result.graphic.attributes.id));
          return;
        }
      }
    }),
  ];

  // Geser pin titik pusat (hanya form).
  if (options.editable) {
    let dragging = false;
    handles.push(
      view.on("drag", async (event) => {
        if (event.action === "start") {
          const hit = await view.hitTest(event, { include: [shapes] });
          dragging = hit.results.some((result) => result.type === "graphic" && result.graphic.attributes?.kind === "center");
        }
        if (!dragging) return;
        event.stopPropagation();
        const point = view.toMap(event);
        if (point?.latitude != null && point.longitude != null && current.circles[0]) {
          const moved = { ...current.circles[0], latitude: round(point.latitude), longitude: round(point.longitude) };
          draw([moved, ...current.circles.slice(1)], current.pins, false);
          if (event.action === "end") options.onPick({ latitude: moved.latitude, longitude: moved.longitude });
        }
        if (event.action === "end") dragging = false;
      }),
    );
  }

  return {
    draw,
    setBasemap(mode) {
      const next = basemaps[mode];
      if (next) map.basemap = next;
    },
    destroy() {
      handles.forEach((handle) => handle.remove());
      view.destroy();
    },
  };
}

/** Koordinat cukup 6 angka di belakang koma (±10 cm). */
function round(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}
