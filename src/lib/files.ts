/** Shared helpers for reading PDF uploads and building session datetimes. */

import { MAX_LOCAL_PDF_BYTES } from "./storage";

export function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export async function readPdfFile(
  file: File,
): Promise<{ name: string; blob: Blob } | { error: string }> {
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return { error: "Please choose a PDF file." };
  }
  if (file.size > MAX_LOCAL_PDF_BYTES) {
    return {
      error: `PDF is too large (max ~${Math.round(MAX_LOCAL_PDF_BYTES / 1024 / 1024)}MB). Try a smaller file or a pattern link.`,
    };
  }
  return { name: file.name, blob: file };
}

/** Local date YYYY-MM-DD + time HH:MM → ISO */
export function localDateTimeToIso(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  return new Date(y, m - 1, d, hh || 0, mm || 0, 0, 0).toISOString();
}

/** Date + duration (hours/minutes) → session start/end around midday for calendar day accuracy */
export function sessionFromDateDuration(
  date: string,
  hours: number,
  minutes: number,
): { startedAt: string; endedAt: string; durationMs: number } | null {
  const h = Math.max(0, Math.floor(hours) || 0);
  const m = Math.max(0, Math.floor(minutes) || 0);
  const durationMs = (h * 60 + m) * 60_000;
  if (!date || durationMs < 60_000) return null;

  const startedAt = localDateTimeToIso(date, "12:00");
  const endedAt = new Date(
    new Date(startedAt).getTime() + durationMs,
  ).toISOString();
  return { startedAt, endedAt, durationMs };
}

export type SessionDraft = {
  id: string;
  date: string;
  hours: number;
  minutes: number;
  notes: string;
};

export function sessionDraftDurationMs(draft: SessionDraft): number {
  const h = Math.max(0, Math.floor(draft.hours) || 0);
  const m = Math.max(0, Math.floor(draft.minutes) || 0);
  return (h * 60 + m) * 60_000;
}
