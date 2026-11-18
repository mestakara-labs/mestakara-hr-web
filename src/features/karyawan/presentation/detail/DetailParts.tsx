import type { ReactNode } from "react";
import { FileText } from "lucide-react";

/**
 * POTONGAN TAMPILAN yang dipakai bersama oleh tab-tab detail karyawan.
 */

/** Link yang membuka file di tab baru, mis. "📄 SK-Pengangkatan.pdf". */
export function FileLink({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 font-medium text-fg-brand hover:underline"
    >
      <FileText className="size-4 shrink-0" />
      {label}
    </a>
  );
}

/** Tulisan abu-abu untuk tab yang belum ada datanya, mis. "Belum ada data batih." */
export function EmptyText({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center typo-body-s text-fg-tertiary">{children}</p>;
}
