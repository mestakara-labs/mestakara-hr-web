/**
 * PILIHAN MOOD dari aplikasi mobile (MOOD-01). Nilai = yang dikirim aplikasi (lihat mobile/lib/features/wellbeing).
 */
export const MOODS = [
  { value: "senang", label: "Senang", emoji: "😄", color: "#1BAA4E" },
  { value: "semangat", label: "Semangat", emoji: "🤩", color: "#5BB3E4" },
  { value: "biasa", label: "Biasa", emoji: "🙂", color: "#A8A29E" },
  { value: "lelah", label: "Lelah", emoji: "😮‍💨", color: "#F58A2B" },
  { value: "stres", label: "Stres", emoji: "😣", color: "#D93B3B" },
] as const;

export type MoodValue = (typeof MOODS)[number]["value"];

export function moodOption(value: string | null | undefined) {
  return MOODS.find((mood) => mood.value === value) ?? null;
}

/** "lelah" -> "Lelah 😮‍💨"; null -> "-" */
export function moodText(value: string | null | undefined): string {
  const mood = moodOption(value);
  return mood ? `${mood.label} ${mood.emoji}` : "-";
}

/** Status tindak lanjut curhat. */
export const NOTE_STATUS_OPTIONS = [
  { value: "new", label: "Baru", tone: "info" },
  { value: "read", label: "Dibaca", tone: "neutral" },
  { value: "needs_follow_up", label: "Perlu Tindak Lanjut", tone: "danger" },
  { value: "done", label: "Selesai", tone: "success" },
] as const;

export type NoteStatus = (typeof NOTE_STATUS_OPTIONS)[number]["value"];

export function noteStatusOption(status: string) {
  return NOTE_STATUS_OPTIONS.find((option) => option.value === status) ?? NOTE_STATUS_OPTIONS[0];
}

/** Bagian hari untuk curhat anonim (waktunya disimpan kasar). */
export const PART_OF_DAY_LABEL: Record<string, string> = { pagi: "pagi", siang: "siang", sore: "sore", malam: "malam" };

/** Tag pilihan cepat curhat — SAMA PERSIS dengan yang dikirim aplikasi mobile (quickNoteTags, termasuk emoji). */
export const NOTE_TAGS = ["💪 Hari yang produktif", "🤝 Kerja tim solid", "😵 Beban kerja berat", "💬 Ingin diskusi dengan atasan"];

/** Tag yang menandai karyawan ingin bicara dengan atasan (dihitung di kartu "Perlu Tindak Lanjut"). */
export const SUPERVISOR_TALK_TAG = "💬 Ingin diskusi dengan atasan";
