import { CircleCheck, TriangleAlert } from "lucide-react";
import { Badge } from "@mestakara/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@mestakara/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@mestakara/ui/table";

import { addDays } from "@/lib/date";

import type { FingerprintConversion } from "../domain/fingerprint-conversion";
import { formatCount, formatFilePeriod, formatSlashDate, formatTime, weekdayShort } from "../domain/fingerprint-rules";

/**
 * Kartu HASIL PEMBACAAN FILE (langkah 1, setelah file dibaca server):
 *
 *   Periode di File                       Dicetak     ID di File  ID Ada Scan  Total Scan
 *   01/10/2026 ~ 31/10/2026 [✓ Sesuai]    31/10/2026  492         318          13.110
 *   Pratinjau isi file (5 tanggal pertama)
 *   No (ID) | Nama           | 1 Kam  | 2 Jum  | ...
 *   1288    | SITI RAHMAWATI | 06.52  | 06.45  |
 *           |                | 14.07  | 14.02  |
 */
export function FileReadResultCard({ conversion }: { conversion: FingerprintConversion }) {
  // Server mengirim maks. 20 ID pertama; yang ditampilkan cukup 5 baris pertama (desain).
  const preview = (conversion.raw_preview ?? []).slice(0, 5);
  // Tanggal kolom pratinjau = 5 tanggal pertama rentang file.
  const dates = Array.from({ length: preview[0]?.days.length ?? 0 }, (_, index) => addDays(conversion.file_period_start, index));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Hasil Pembacaan File</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          <div className="col-span-2 flex flex-col gap-1">
            <dt className="typo-body-s text-fg-tertiary">Periode di File</dt>
            <dd className="flex flex-wrap items-center gap-2 typo-label-m text-fg-heading">
              {formatFilePeriod(conversion.file_period_start, conversion.file_period_end)}
              {conversion.period_matches ? (
                <Badge variant="success">
                  <CircleCheck />
                  Sesuai periode
                </Badge>
              ) : (
                <Badge variant="warning">
                  <TriangleAlert />
                  Berbeda dengan periode
                </Badge>
              )}
            </dd>
          </div>
          <Stat label="Dicetak" value={conversion.printed_at ? formatSlashDate(conversion.printed_at) : "-"} />
          <Stat label="ID di File" value={formatCount(conversion.machine_id_count)} />
          <Stat label="ID Ada Scan" value={formatCount(conversion.ids_with_scan)} />
          <Stat label="Total Scan" value={formatCount(conversion.total_scans)} />
        </dl>

        {preview.length > 0 && (
          <>
            <p className="typo-label-m text-fg-secondary">Pratinjau isi file ({dates.length} tanggal pertama)</p>
            <div className="overflow-x-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No (ID)</TableHead>
                    <TableHead>Nama</TableHead>
                    {dates.map((date) => (
                      <TableHead key={date} className="whitespace-nowrap">
                        {Number(date.slice(8))} {weekdayShort(date)}
                      </TableHead>
                    ))}
                    <TableHead>…</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.map((row) => (
                    <TableRow key={row.machine_id}>
                      <TableCell>{row.machine_id}</TableCell>
                      <TableCell className="whitespace-nowrap">{row.machine_name}</TableCell>
                      {row.days.map((times, index) => (
                        <TableCell key={dates[index] ?? index} className="align-top tabular-nums">
                          {times.length === 0 ? (
                            <span className="text-fg-tertiary">–</span>
                          ) : (
                            times.map((time) => <span key={time} className="block">{formatTime(time)}</span>)
                          )}
                        </TableCell>
                      ))}
                      <TableCell className="text-fg-tertiary">…</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <p className="typo-body-s text-fg-tertiary">
              Satu sel bisa berisi beberapa jam scan. Sel kosong berarti tidak ada scan pada tanggal itu.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="typo-body-s text-fg-tertiary">{label}</dt>
      <dd className="typo-label-m text-fg-heading tabular-nums">{value}</dd>
    </div>
  );
}
