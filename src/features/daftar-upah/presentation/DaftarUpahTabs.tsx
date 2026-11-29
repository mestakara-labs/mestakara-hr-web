import Link from "next/link";
import { FileText, Smartphone } from "lucide-react";
import { cn } from "cn";

/** Alamat Daftar Upah; tab Slip = `?tab=slip`. */
export const DAFTAR_UPAH_URL = "/dashboard/upah/daftar-upah";

export type DaftarUpahTab = "payroll" | "slip";

/**
 * BILAH TAB DAFTAR UPAH (desain v2): [📄 Daftar Upah] [📱 Slip di Aplikasi · Tahap 2].
 * Berupa tautan (bukan state), supaya tab bisa dibuka langsung dari alamat dan tombol Back berfungsi.
 */
export function DaftarUpahTabs({ active }: { active: DaftarUpahTab }) {
  const items: { value: DaftarUpahTab; label: string; href: string; icon: typeof FileText; tag?: string }[] = [
    { value: "payroll", label: "Daftar Upah", href: DAFTAR_UPAH_URL, icon: FileText },
    { value: "slip", label: "Slip di Aplikasi", href: `${DAFTAR_UPAH_URL}?tab=slip`, icon: Smartphone, tag: "Tahap 2" },
  ];
  return (
    <nav aria-label="Tab Daftar Upah" className="flex gap-1 border-b border-border">
      {items.map((item) => {
        const Icon = item.icon;
        const selected = item.value === active;
        return (
          <Link
            key={item.value}
            href={item.href}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 typo-label-m transition-colors",
              selected ? "border-fg-brand text-fg-brand" : "border-transparent text-fg-secondary hover:text-fg-primary",
            )}
          >
            <Icon className="size-4" />
            {item.label}
            {item.tag && <span className="rounded-sm bg-warning-subtle px-1.5 typo-label-s text-fg-warning">{item.tag}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
