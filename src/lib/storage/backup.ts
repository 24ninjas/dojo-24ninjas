/*
 * Backup file the student owns (PRD, data protection layer 3; FR-10).
 * Backup: every namespace except "meta" goes into one small JSON file that the
 * student shares to Google Drive, WhatsApp or Files. Restore: they pick that file.
 * No server is involved at any point.
 */
import { z } from "zod";
import { META_NS, getItem, readAll, replaceAll, setItem, type Snapshot } from "./db";

export const BACKUP_FORMAT = 1;
const LAST_BACKUP_KEY = "lastBackupAt";

const backupSchema = z.object({
  app: z.literal("dojo"),
  format: z.number().int().min(1).max(BACKUP_FORMAT),
  exportedAt: z.string().datetime(),
  data: z.record(
    z
      .string()
      .min(1)
      .regex(/^[^/]+$/),
    z.record(z.unknown()),
  ),
});

export type BackupFile = z.infer<typeof backupSchema>;

export async function createBackup(now = new Date()): Promise<BackupFile> {
  return {
    app: "dojo",
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    data: await readAll(),
  };
}

export function backupFileName(now = new Date(), ext = "json") {
  const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  return `dojo-backup-${d}.${ext}`;
}

export type BackupResult = "shared" | "downloaded" | "cancelled";

/**
 * Create a backup and hand it to the share sheet, or download it where sharing
 * files is not supported (most desktop browsers).
 *
 * Android Chrome only shares files whose type is on its allowlist, and JSON is not on
 * it, so we try .json first and then the same JSON as .txt, which is allowed.
 * Restore accepts both.
 */
export async function shareBackup(now = new Date()): Promise<BackupResult> {
  const json = JSON.stringify(await createBackup(now), null, 2);
  const jsonFile = new File([json], backupFileName(now, "json"), { type: "application/json" });
  const txtFile = new File([json], backupFileName(now, "txt"), { type: "text/plain" });
  const candidates = [jsonFile, txtFile];
  const nav = typeof navigator !== "undefined" ? navigator : undefined;
  const shareable = nav?.share && candidates.find((f) => nav.canShare?.({ files: [f] }));

  if (shareable) {
    try {
      await nav.share({ files: [shareable], title: "Dojo backup" });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "cancelled";
      // Sharing failed for another reason (e.g. lost user activation): fall back to download.
      download(jsonFile);
      await markBackedUp(now);
      return "downloaded";
    }
    await markBackedUp(now);
    return "shared";
  }

  download(jsonFile);
  await markBackedUp(now);
  return "downloaded";
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

async function markBackedUp(at: Date) {
  await setItem(META_NS, LAST_BACKUP_KEY, at.toISOString());
}

export async function getLastBackupAt(): Promise<Date | null> {
  const v = await getItem<string>(META_NS, LAST_BACKUP_KEY);
  return v ? new Date(v) : null;
}

export class RestoreError extends Error {}

/** Parse and check a backup file's text. Throws RestoreError with a message a student can act on. */
export function parseBackup(text: string): BackupFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new RestoreError("This file is not a Dojo backup.");
  }
  if (raw && typeof raw === "object" && "app" in raw && (raw as { app: unknown }).app === "dojo") {
    const fmt = (raw as { format?: unknown }).format;
    if (typeof fmt === "number" && fmt > BACKUP_FORMAT) {
      throw new RestoreError(
        "This backup is from a newer version of Dojo. Reload Dojo and try again.",
      );
    }
  }
  const parsed = backupSchema.safeParse(raw);
  if (!parsed.success) throw new RestoreError("This file is not a Dojo backup.");
  return parsed.data;
}

const MAX_BACKUP_BYTES = 20 * 1024 * 1024;

/** Blob.text() with a FileReader fallback for older browsers (Safari before 14). */
export function readText(file: Blob): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsText(file);
  });
}

/** Read a picked file and check it is a Dojo backup. Changes nothing. */
export async function readBackupFile(file: Blob): Promise<BackupFile> {
  if (file.size > MAX_BACKUP_BYTES)
    throw new RestoreError("This file is too big to be a Dojo backup.");
  return parseBackup(await readText(file));
}

/** Replace everything on this phone with a checked backup. All or nothing. */
export async function applyBackup(backup: BackupFile): Promise<void> {
  await replaceAll(backup.data as Snapshot);
  // The data on the phone now matches that backup, so it counts as backed up then.
  await markBackedUp(new Date(backup.exportedAt));
}

/** Read, check and apply in one go. */
export async function restoreFromFile(file: Blob): Promise<BackupFile> {
  const backup = await readBackupFile(file);
  await applyBackup(backup);
  return backup;
}
