"use client";

import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "cn";

import { stickyCellClass, stickyHeadClass } from "./sticky";

/** Posisi satu kolom beku. */
export interface FrozenColumn {
  /** Jarak dari kiri (px), hasil ukur lebar kolom beku di depannya */
  left: number;
  /** Kolom beku terakhir (diberi garis batas kanan) */
  edge: boolean;
}

export type FrozenColumns = Record<string, FrozenColumn>;

/**
 * KOLOM BEKU OTOMATIS (TableConfig.freezeColumn): kolom nama dan semua kolom di depannya tetap terlihat
 * saat tabel digeser. Jarak kiri tiap kolom DIUKUR dari lebar judul kolom sebelumnya (ResizeObserver),
 * jadi lebar kolom centang / No tidak perlu dikunci.
 *
 *   const { frozen, headRef } = useFrozenColumns(columnIds, "employee");
 *   <TableHead ref={headRef(column.id)} className={frozenHeadClass(frozen[column.id])} style={frozenStyle(frozen[column.id])}>
 */
export function useFrozenColumns(columnIds: string[], freezeColumn: string | null) {
  const lastIndex = freezeColumn ? columnIds.indexOf(freezeColumn) : -1;
  const frozenIds = lastIndex >= 0 ? columnIds.slice(0, lastIndex + 1) : [];
  const key = frozenIds.join("|");

  const elements = useRef(new Map<string, HTMLElement>());
  const callbacks = useRef(new Map<string, (element: HTMLElement | null) => void>());
  const [lefts, setLefts] = useState<number[]>([]);
  // Naik setiap kali judul kolom muncul/hilang (mis. tabel baru tampil setelah data dimuat) -> ukur ulang.
  const [mounted, setMounted] = useState(0);

  // Fungsi ref TETAP per kolom (bukan dibuat ulang tiap render), supaya React hanya memanggilnya saat muncul/hilang.
  const headRef = useCallback((columnId: string) => {
    let callback = callbacks.current.get(columnId);
    if (!callback) {
      callback = (element: HTMLElement | null) => {
        if (element) elements.current.set(columnId, element);
        else elements.current.delete(columnId);
        setMounted((count) => count + 1);
      };
      callbacks.current.set(columnId, callback);
    }
    return callback;
  }, []);

  useLayoutEffect(() => {
    const ids = key ? key.split("|") : [];
    if (ids.length === 0) return;
    const measure = () => {
      let offset = 0;
      const next = ids.map((id) => {
        const left = offset;
        offset += elements.current.get(id)?.offsetWidth ?? 0;
        return left;
      });
      setLefts((previous) => (previous.length === next.length && previous.every((value, index) => value === next[index]) ? previous : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    ids.forEach((id) => {
      const element = elements.current.get(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, [key, mounted]);

  const frozen: FrozenColumns = {};
  frozenIds.forEach((id, index) => {
    frozen[id] = { left: lefts[index] ?? 0, edge: index === frozenIds.length - 1 };
  });

  return { frozen, frozenIds, headRef };
}

/** Kelas judul kolom beku. */
export function frozenHeadClass(column: FrozenColumn | undefined): string | undefined {
  return column ? stickyHeadClass("", { edge: column.edge }) : undefined;
}

/** Kelas sel isi kolom beku (latar ikut baris belang). */
export function frozenCellClass(column: FrozenColumn | undefined): string | undefined {
  return column ? cn(stickyCellClass("", { edge: column.edge })) : undefined;
}

/** Gaya `left` kolom beku. */
export function frozenStyle(column: FrozenColumn | undefined): CSSProperties | undefined {
  return column ? { left: column.left } : undefined;
}

/**
 * KOLOM BEKU untuk TABEL BIASA (tanpa DataTable): bekukan kolom nama karyawan dan kolom di depannya.
 *
 *   const frozen = useFrozenTable(["no", "employee"], "employee");
 *   <TableHead {...frozen.head("no")}>No</TableHead>
 *   <TableHead {...frozen.head("employee")}>Karyawan</TableHead>
 *   ...
 *   <TableCell {...frozen.cell("no")}>1</TableCell>
 *   <TableCell {...frozen.cell("employee")}>Siti</TableCell>
 *
 * `columnIds` = id kolom dari kiri SAMPAI kolom yang dibekukan (kolom sesudahnya tidak perlu disebut).
 * `extraClass` digabung dengan kelas beku, mis. frozen.head("employee", "min-w-52").
 */
export function useFrozenTable(columnIds: string[], freezeColumn: string) {
  const { frozen, headRef } = useFrozenColumns(columnIds, freezeColumn);
  return {
    head: (columnId: string, extraClass?: string) => ({
      ref: headRef(columnId),
      className: cn(extraClass, frozenHeadClass(frozen[columnId])),
      style: frozenStyle(frozen[columnId]),
    }),
    /** Sel judul baris kedua (mis. baris kotak cari): latar putih */
    subHead: (columnId: string, extraClass?: string) => ({
      className: cn(extraClass, frozen[columnId] && cn(frozenHeadClass(frozen[columnId]), "bg-surface")),
      style: frozenStyle(frozen[columnId]),
    }),
    cell: (columnId: string, extraClass?: string) => ({
      className: cn(extraClass, frozenCellClass(frozen[columnId])),
      style: frozenStyle(frozen[columnId]),
    }),
  };
}
