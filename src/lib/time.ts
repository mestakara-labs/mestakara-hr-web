/**
 * Ubah teks jam ke bentuk "HH:MM" yang diterima backend (aturan `date_format:H:i`).
 *
 * Data lama dari server kadang ikut berdetik. Detik dibuang, jam satu digit diberi nol.
 *
 *   toHourMinute("07:00:00") -> "07:00"
 *   toHourMinute("7:05")     -> "07:05"
 *   toHourMinute("")         -> ""
 *   toHourMinute(null)       -> ""
 */
export function toHourMinute(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!match) return value;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

/**
 * Baca ketikan jam bebas menjadi "HH:MM", atau null bila bukan jam yang sah (00:00–23:59).
 *
 *   parseTypedTime("7")      -> "07:00"
 *   parseTypedTime("730")    -> "07:30"
 *   parseTypedTime("0730")   -> "07:30"
 *   parseTypedTime("7.30")   -> "07:30"
 *   parseTypedTime("17:5")   -> "17:05"
 *   parseTypedTime("25:00")  -> null
 */
export function parseTypedTime(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  let hour: string;
  let minute: string;
  const separated = /^(\d{1,2})[:.](\d{0,2})$/.exec(trimmed);
  if (separated) {
    [, hour, minute] = separated;
  } else if (/^\d{1,4}$/.test(trimmed)) {
    // Tanpa pemisah: 1–2 digit = jam saja, 3 digit = H MM, 4 digit = HH MM.
    hour = trimmed.length <= 2 ? trimmed : trimmed.slice(0, trimmed.length - 2);
    minute = trimmed.length <= 2 ? "" : trimmed.slice(-2);
  } else {
    return null;
  }

  const h = Number(hour);
  const m = Number(minute || "0");
  if (h > 23 || m > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
