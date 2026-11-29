import { Badge } from "@mestakara/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";
import { cn } from "cn";

import type { AttendanceRecordSummary } from "../domain/attendance-record";

const percent = (value: number | null | undefined) => (value == null ? "-" : `${value.toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`);

/**
 * KARTU "KEHADIRAN PER SUBUNIT" (desain v2), urut dari kehadiran terendah:
 *
 *   Subunit            Karyawan  Kehadiran        Tepat Waktu      Terlambat  Pulang Cepat  Tidak Hadir  Tanpa Ket.  Perlu Ditinjau
 *   Agrowisata Malabar      20   ▇▇▇▇▇ 93,3%     ▇▇▇▇▇ 90,8%         47          11           37          8            (5)
 *   ...
 *   Total Unit             186         94,2%           91,4%        412          96          296         49            38
 *
 * Bilah oranye = di bawah rata-rata unit; hijau / biru = sama atau di atas rata-rata.
 */
export function SubUnitAttendanceCard({ summary }: { summary: AttendanceRecordSummary }) {
  const total = summary.unit_total;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kehadiran per Subunit</CardTitle>
        <CardDescription>Urut dari kehadiran terendah. Oranye = di bawah rata-rata unit.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-hidden rounded-lg border border-border">
          <Table striped className="min-w-[56rem]">
            <TableHeader>
              <TableRow>
                <TableHead>Subunit</TableHead>
                <TableHead className="text-right">Karyawan</TableHead>
                <TableHead>Kehadiran</TableHead>
                <TableHead>Tepat Waktu</TableHead>
                <TableHead className="text-right">Terlambat</TableHead>
                <TableHead className="text-right">Pulang Cepat</TableHead>
                <TableHead className="text-right">Tidak Hadir</TableHead>
                <TableHead className="text-right">Tanpa Keterangan</TableHead>
                <TableHead className="text-right">Perlu Ditinjau</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {summary.by_sub_unit.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} className="py-8 text-center text-fg-tertiary">
                    Belum ada data kehadiran di periode ini.
                  </TableCell>
                </TableRow>
              )}
              {summary.by_sub_unit.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-fg-link">{row.name}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.employees}</TableCell>
                  <TableCell>
                    <RateBar value={row.attendance_rate} below={row.attendance_rate < total.attendance_rate} tone="success" />
                  </TableCell>
                  <TableCell>
                    <RateBar value={row.punctuality_rate} below={row.punctuality_rate < total.punctuality_rate} tone="info" />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.late}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.early_leave}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.absent}</TableCell>
                  <TableCell className={cn("text-right tabular-nums", row.without_notice > 10 && "text-fg-danger")}>
                    {row.without_notice}
                  </TableCell>
                  <TableCell className="text-right">
                    {row.unreviewed > 0 ? (
                      <Badge variant="warning" dot={false}>
                        {row.unreviewed}
                      </Badge>
                    ) : (
                      <span className="text-fg-tertiary">0</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell>Total Unit</TableCell>
                <TableCell className="text-right tabular-nums">{total.employees}</TableCell>
                <TableCell className="tabular-nums">{percent(total.attendance_rate)}</TableCell>
                <TableCell className="tabular-nums">{percent(total.punctuality_rate)}</TableCell>
                <TableCell className="text-right tabular-nums">{total.late}</TableCell>
                <TableCell className="text-right tabular-nums">{total.early_leave}</TableCell>
                <TableCell className="text-right tabular-nums">{total.absent}</TableCell>
                <TableCell className="text-right tabular-nums">{total.without_notice}</TableCell>
                <TableCell className="text-right tabular-nums">{total.unreviewed}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

/** Bilah persen kecil + angkanya: oranye bila di bawah rata-rata unit. */
function RateBar({ value, below, tone }: { value: number; below: boolean; tone: "success" | "info" }) {
  const fill = below ? "bg-warning" : tone === "success" ? "bg-success" : "bg-info";
  return (
    <div className="flex items-center gap-2">
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-subtle">
        <span className={cn("block h-full rounded-full", fill)} style={{ width: `${Math.min(100, value)}%` }} />
      </span>
      <span className="typo-label-m tabular-nums">{percent(value)}</span>
    </div>
  );
}
