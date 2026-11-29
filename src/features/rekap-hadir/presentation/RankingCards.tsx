import Link from "next/link";
import { AlarmClock, Trophy, UserRoundX, type LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { cn } from "cn";

import type { AttendanceRecordSummary, RankedEmployee } from "../domain/attendance-record";

interface RankingCardsProps {
  summary: AttendanceRecordSummary;
  /** Alamat Detail Absensi Karyawan untuk satu karyawan */
  employeeHref: (employeeId: string) => string;
}

/**
 * TIGA KARTU PERINGKAT (desain v2), 5 karyawan per kartu:
 *
 *   [🏆 Paling Rajin]            [⚠ Perlu Perhatian]            [⏰ Paling Sering Terlambat]
 *   1 Dewi Lestari   100%        1 Ujang Suryana    63%         1 Asep Kurnia    9 kali
 *     Kebun Kertamanah · Regu      12/19 hari · 4 tanpa ket.      rata-rata 21 menit
 */
export function RankingCards({ summary, employeeHref }: RankingCardsProps) {
  const { ranking } = summary;
  const percent = (value: number | null = 0) => `${(value ?? 0).toLocaleString("id-ID", { maximumFractionDigits: 0 })}%`;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <RankingCard
        title="Paling Rajin"
        description="Kehadiran dan ketepatan waktu tertinggi"
        icon={Trophy}
        tone="success"
        items={ranking.most_diligent}
        employeeHref={employeeHref}
        value={(item) => percent(item.attendance_rate)}
        detail={(item) => `${item.present_days}/${item.scheduled_days} hari · tepat ${item.on_time_days}`}
      />
      <RankingCard
        title="Perlu Perhatian"
        description="Kehadiran terendah di periode ini"
        icon={UserRoundX}
        tone="danger"
        items={ranking.needs_attention}
        employeeHref={employeeHref}
        value={(item) => percent(item.attendance_rate)}
        detail={(item) => `${item.present_days}/${item.scheduled_days} hari · ${item.absence_note ?? "-"}`}
      />
      <RankingCard
        title="Paling Sering Terlambat"
        description="Jumlah terlambat terbanyak di periode ini"
        icon={AlarmClock}
        tone="warning"
        items={ranking.most_late}
        employeeHref={employeeHref}
        value={(item) => `${item.late_count ?? 0} kali`}
        detail={(item) => `rata-rata ${item.avg_late_minutes ?? 0} menit`}
      />
    </div>
  );
}

const TONE = {
  success: "bg-success-subtle text-fg-success",
  danger: "bg-danger-subtle text-fg-danger",
  warning: "bg-warning-subtle text-fg-warning",
} as const;

interface RankingCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  tone: keyof typeof TONE;
  items: RankedEmployee[];
  employeeHref: (employeeId: string) => string;
  /** Angka di kanan, mis. "100%" */
  value: (item: RankedEmployee) => string;
  /** Keterangan kecil di bawah angka */
  detail: (item: RankedEmployee) => string;
}

function RankingCard({ title, description, icon: Icon, tone, items, employeeHref, value, detail }: RankingCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex items-start gap-3">
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", TONE[tone])}>
            <Icon className="size-4.5" />
          </span>
          <div className="flex flex-col gap-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="py-4 text-center typo-body-s text-fg-tertiary">Belum ada data di periode ini.</p>
        ) : (
          <ol className="flex flex-col divide-y divide-border">
            {items.map((item, index) => (
              <li key={item.employee.id} className="flex items-start gap-3 py-2.5">
                <span className={cn("mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full typo-label-s", TONE[tone])}>
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={employeeHref(item.employee.id)} className="block truncate typo-label-m text-fg-link hover:underline" title={item.employee.name}>
                    {item.employee.name}
                  </Link>
                  <p className="truncate typo-body-s text-fg-tertiary">
                    {[item.employee.sub_unit?.name, item.employee.work_group_name].filter(Boolean).join(" · ") || "-"}
                  </p>
                </div>
                {/* Keterangan kanan dibatasi lebarnya (boleh turun baris), supaya nama di kiri tidak terlipat. */}
                <div className="max-w-[45%] shrink-0 text-right">
                  <p className="typo-label-m text-fg-heading tabular-nums">{value(item)}</p>
                  <p className="typo-body-s text-fg-tertiary">{detail(item)}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
