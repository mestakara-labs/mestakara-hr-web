import { LifeBuoy, Smartphone, SmartphoneNfc, UserCheck } from "lucide-react";

import type { StatTone } from "@/components/shared/ProportionBar";
import { SummaryCard, SummaryCardGrid, type SummaryDetail } from "@/components/shared/SummaryCard";
import { formatShare } from "@/lib/dashboard-format";

import type { MobileAccountSummary } from "../domain/mobile-account";
import { shortEmploymentStatus } from "../domain/mobile-account-rules";

/** Warna titik untuk status kepegawaian di kartu Akun Aktif (urutan = terbanyak dulu). */
const STATUS_DOTS: StatTone[] = ["success", "info", "warning", "accent"];

/** Berapa status kepegawaian yang ditulis di kartu Akun Aktif (sisanya tidak dirinci). */
const MAX_STATUS_ROWS = 3;

/** Nilai & keterangan kartu selama backend belum mengirim angka desain v2. */
const NOT_AVAILABLE = "-";
const NOT_AVAILABLE_NOTE = "belum tersedia dari server";

/** 1234 -> "1.234". */
const count = (value: number | null | undefined) => (value == null ? "-" : value.toLocaleString("id-ID"));

/**
 * EMPAT KARTU RINGKASAN di atas tabel Akun & Perangkat (desain v2):
 *
 *   [Akun Aktif 348 akun] [Casual Siap Absen 88%] [Perangkat Terikat 331 HP] [Perlu Bantuan Admin 26 akun]
 *
 * Semua angka dihitung server (GET /mobile-accounts/summary); di sini hanya disusun.
 * Angka desain v2 yang belum dikirim server tampil "-" (bukan 0), lihat MobileAccountSummary.
 */
export function MobileAccountSummaryCards({ summary }: { summary: MobileAccountSummary }) {
  const { casual, devices, needs_help: needsHelp } = summary;

  const statusDetails: SummaryDetail[] = (summary.active_by_status ?? []).slice(0, MAX_STATUS_ROWS).map((item, index) => ({
    label: shortEmploymentStatus(item.label, "Belum diisi"),
    value: count(item.count),
    dot: STATUS_DOTS[index],
  }));
  // Rincian status hanya menghitung akun berstatus "active" (sudah terikat HP). Akun aktif lain = belum pernah login
  // atau menunggu HP baru (kesepakatan backend), jadi ditulis terpisah supaya rincian cocok dengan total di atas.
  statusDetails.push({ label: "Belum Login", value: count(summary.never_logged_in) });
  if (needsHelp?.awaiting_device) statusDetails.push({ label: "Menunggu HP Baru", value: count(needsHelp.awaiting_device) });
  if (summary.inactive_accounts !== undefined) {
    statusDetails.push({ label: "Akun Nonaktif", value: count(summary.inactive_accounts) });
  }

  return (
    <SummaryCardGrid>
      <SummaryCard
        title="Akun Aktif"
        icon={UserCheck}
        value={count(summary.active_accounts)}
        unit="akun"
        note={`dari ${count(summary.active_employees)} karyawan aktif (${formatShare(summary.active_accounts, summary.active_employees)})`}
        bar={{ segments: [{ value: summary.active_accounts, tone: "success" }], total: summary.active_employees }}
        details={statusDetails}
      />

      <SummaryCard
        title="Casual Siap Absen"
        icon={Smartphone}
        tone="info"
        value={casual ? formatShare(casual.ready, casual.total) : NOT_AVAILABLE}
        note={
          casual
            ? `${count(casual.ready)} dari ${count(casual.total)} Casual sudah login dan HP terikat`
            : `${count(summary.casual_without_account)} Casual belum punya akun`
        }
        bar={casual ? { segments: [{ value: casual.ready, tone: "info" }], total: casual.total } : undefined}
        details={
          casual
            ? [
                { label: "Siap Absen", value: count(casual.ready), dot: "info" },
                { label: "Akun Belum Login", value: count(casual.never_logged_in), dot: "warning" },
                { label: "Belum Punya Akun", value: count(casual.without_account), dot: "danger" },
                {
                  label: "Regu Tanpa Lokasi Absen",
                  value: `${count(casual.in_groups_without_location)} orang`,
                  emphasis: casual.in_groups_without_location > 0 ? "warning" : undefined,
                },
              ]
            : undefined
        }
      />

      <SummaryCard
        title="Perangkat Terikat"
        icon={SmartphoneNfc}
        tone="accent"
        value={count(summary.bound_devices)}
        unit="HP"
        note={devices ? `satu akun satu HP · ${devices.changed_this_month} ganti HP bulan ini` : "satu akun satu HP"}
        bar={
          devices
            ? {
                segments: [
                  { value: devices.android_14_plus, tone: "success", label: "Android 14 ke atas" },
                  { value: devices.android_11_13, tone: "info", label: "Android 11–13" },
                  { value: devices.android_10_below, tone: "warning", label: "Android 10 ke bawah" },
                ],
              }
            : undefined
        }
        details={
          devices
            ? [
                { label: "Android 14 ke Atas", value: count(devices.android_14_plus), dot: "success" },
                { label: "Android 11–13", value: count(devices.android_11_13), dot: "info" },
                { label: "Android 10 ke Bawah", value: count(devices.android_10_below), dot: "warning" },
                {
                  label: `Aplikasi Versi Lama (< ${devices.min_app_version})`,
                  value: count(devices.outdated_app),
                  emphasis: devices.outdated_app > 0 ? "warning" : undefined,
                },
              ]
            : undefined
        }
      />

      <SummaryCard
        title="Perlu Bantuan Admin"
        icon={LifeBuoy}
        tone="danger"
        value={needsHelp ? count(needsHelp.total) : NOT_AVAILABLE}
        unit={needsHelp ? "akun" : undefined}
        note={
          needsHelp
            ? needsHelp.total > 0
              ? "butuh tindakan admin segera"
              : "tidak ada akun yang perlu dibantu"
            : NOT_AVAILABLE_NOTE
        }
        bar={
          needsHelp
            ? { segments: [{ value: needsHelp.total, tone: "warning" }], total: Math.max(summary.active_accounts, needsHelp.total) }
            : undefined
        }
        details={
          needsHelp
            ? [
                { label: "Belum Login > 7 Hari", value: count(needsHelp.not_logged_in_7_days) },
                { label: "Menunggu HP Baru", value: count(needsHelp.awaiting_device) },
                { label: "Absen Tertunda di HP", value: count(needsHelp.pending_events) },
              ]
            : [
                { label: "Belum Login", value: count(summary.never_logged_in) },
                { label: "Absen Tertunda di HP", value: count(summary.pending_events.devices) },
              ]
        }
      />
    </SummaryCardGrid>
  );
}
