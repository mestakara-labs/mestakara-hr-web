import type { ComponentType, ReactNode } from "react";
import { cn } from "cn";

/**
 * KOTAK INFO untuk halaman / panel detail (desain figcraft "Data Karyawan – Detail (Biodata)").
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ [ikon]  Data Pribadi                          │  <- judul (opsional), latar abu-abu
 *   │         Identitas sesuai KTP                  │
 *   ├──────────────────────────────────────────────┤
 *   │ No. KTP            3213 2611 0177 0008        │  <- InfoRow: label kiri, isi kanan,
 *   │ Jenis Kelamin      Laki-laki                  │     dipisah garis tipis
 *   └──────────────────────────────────────────────┘
 *
 * Pemakaian:
 *   <InfoPanel icon={UserRound} title="Data Pribadi" description="Identitas sesuai KTP">
 *     <InfoRow label="Jenis Kelamin">Laki-laki</InfoRow>
 *   </InfoPanel>
 *
 * Isi dua kolom (kotak lebar, mis. info regu): bungkus baris dengan dua <InfoList> di dalam <InfoColumns>,
 * lalu beri InfoPanel `bare` supaya baris tidak dibungkus <dl> lagi.
 */
export function InfoPanel({
  icon: Icon,
  title,
  description,
  action,
  bare = false,
  className,
  children,
}: {
  /** Ikon lucide di samping judul */
  icon?: ComponentType<{ className?: string }>;
  /** Tanpa judul = kotak berisi baris saja */
  title?: ReactNode;
  description?: ReactNode;
  /** Tombol kecil di kanan judul, mis. "Ubah" */
  action?: ReactNode;
  /** true = `children` sudah berisi <InfoList> / <InfoColumns> sendiri */
  bare?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-border bg-surface", className)}>
      {title && (
        <header className="flex items-center gap-3 border-b border-border bg-subtle px-4 py-3">
          {Icon && (
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-fg-secondary">
              <Icon className="size-4" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="typo-label-l text-fg-primary">{title}</h3>
            {description && <p className="typo-body-s text-fg-tertiary">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {bare ? children : <InfoList>{children}</InfoList>}
    </section>
  );
}

/** Daftar baris InfoRow yang dipisah garis tipis. */
export function InfoList({ className, children }: { className?: string; children: ReactNode }) {
  return <dl className={cn("divide-y divide-border", className)}>{children}</dl>;
}

/**
 * Dua daftar berdampingan di layar lebar (garis tegak di tengah), bertumpuk di layar kecil:
 *
 *   <InfoColumns>
 *     <InfoList>…kiri…</InfoList>
 *     <InfoList>…kanan…</InfoList>
 *   </InfoColumns>
 */
export function InfoColumns({ children }: { children: ReactNode }) {
  return (
    <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">{children}</div>
  );
}

/**
 * Satu baris "Label   Isi". Isi kosong (null / undefined / "") ditulis "-".
 * Di layar kecil label pindah ke atas isi.
 */
export function InfoRow({ label, children }: { label: ReactNode; children?: ReactNode }) {
  const isEmpty = children === null || children === undefined || children === "";

  return (
    <div className="grid gap-1 px-4 py-3 sm:grid-cols-[minmax(7rem,10rem)_1fr] sm:items-center sm:gap-4">
      <dt className="typo-body-s text-fg-tertiary">{label}</dt>
      <dd className="min-w-0 typo-body-m font-medium break-words text-fg-primary">{isEmpty ? "-" : children}</dd>
    </div>
  );
}

/** Keterangan kecil abu-abu di bawah isi InfoRow, mis. "4 slot · siklus 7 hari". */
export function InfoNote({ children }: { children: ReactNode }) {
  return <span className="block typo-body-s font-normal text-fg-tertiary">{children}</span>;
}

/** Penanda kecil di samping isi InfoRow, mis. usia "54 thn" atau "2 anggota batih". */
export function InfoChip({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        "ml-2 inline-flex items-center rounded-full bg-subtle px-2 py-0.5 align-middle typo-label-s font-normal text-fg-secondary",
        className,
      )}
    >
      {children}
    </span>
  );
}
