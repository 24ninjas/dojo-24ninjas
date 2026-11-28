import { useRef, useState } from "react";
import { format } from "date-fns";
import { ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  RestoreError,
  applyBackup,
  readBackupFile,
  shareBackup,
  useLastBackupAt,
  useStorageStatus,
  useStored,
  type BackupFile,
} from "@/lib/storage";
import { DEFAULT_INTERVAL, type ReminderInterval } from "@/lib/reminders";
import { SettingsGroup, SettingsRow } from "./SettingsGroup";
import { lastBackupText } from "./lastBackupText";

function StorageRow() {
  const { status, request } = useStorageStatus();
  const hint =
    status === "protected"
      ? "Saved on this device only"
      : status === "unsupported"
        ? "This browser can't protect storage. Back up often."
        : "The browser may clear it when space runs low";
  return (
    <SettingsRow label="Storage" hint={status ? hint : " "}>
      {status === "protected" && (
        <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[13px] font-semibold text-primary-ink">
          <ShieldCheck size={16} strokeWidth={2} aria-hidden />
          Protected
        </span>
      )}
      {status === "unprotected" && (
        <Button
          variant="outline"
          size="sm"
          onClick={async () => {
            const s = await request();
            if (s === "protected") toast.success("Storage is protected");
            else toast("Not yet. Add Dojo to your home screen, then try again.");
          }}
        >
          Protect
        </Button>
      )}
    </SettingsRow>
  );
}

function BackupRow() {
  const at = useLastBackupAt();
  const [busy, setBusy] = useState(false);
  return (
    <SettingsRow label="Backup" hint={lastBackupText(at)}>
      <Button
        variant="secondary"
        size="sm"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            const r = await shareBackup();
            if (r === "downloaded") toast.success("Backup saved to your downloads");
            else if (r === "shared") toast.success("Backup ready. Keep the file somewhere safe.");
          } catch {
            toast.error("Could not create the backup. Try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        Back up now
      </Button>
    </SettingsRow>
  );
}

function RestoreRow() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);

  const onPick = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ""; // allow picking the same file again
    if (!file) return;
    try {
      setPending(await readBackupFile(file));
    } catch (e) {
      toast.error(e instanceof RestoreError ? e.message : "Could not read that file.");
    }
  };

  const confirm = async () => {
    if (!pending) return;
    try {
      await applyBackup(pending);
      toast.success("Backup restored");
    } catch {
      toast.error("Restore failed. Nothing on this phone was changed.");
    } finally {
      setPending(null);
    }
  };

  return (
    <SettingsRow label="Restore from a backup file" hint="Use this on a new phone too">
      <input
        ref={inputRef}
        type="file"
        // Android shares JSON backups as .txt, so accept both.
        accept=".json,.txt,application/json,text/plain"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => void onPick(e.target.files?.[0])}
      />
      <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
        Restore
      </Button>
      <AlertDialog open={pending !== null} onOpenChange={(o) => !o && setPending(null)}>
        {/* Brand: 20px card, and a margin on narrow phones. */}
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Replace your data?</AlertDialogTitle>
            <AlertDialogDescription>
              {pending &&
                `This backup is from ${format(new Date(pending.exportedAt), "d MMM yyyy, h:mm a")}. `}
              Everything on this phone will be replaced with it. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirm()}>Restore</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsRow>
  );
}

function ReminderRow() {
  const [interval, setInterval] = useStored<ReminderInterval>(
    "app",
    "backupInterval",
    DEFAULT_INTERVAL,
  );
  return (
    <SettingsRow label={<label htmlFor="remind">Backup reminder</label>}>
      <select
        id="remind"
        value={interval}
        onChange={(e) => void setInterval(Number(e.target.value) as ReminderInterval)}
        className="h-10 shrink-0 rounded-full border border-input bg-transparent px-3 text-[13px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value={14}>Every 14 days</option>
        <option value={7}>Every 7 days</option>
        <option value={0}>Off</option>
      </select>
    </SettingsRow>
  );
}

/** "Your data" group: storage status, backup, restore and the reminder (FR-10, FR-11). */
export function DataSettings() {
  return (
    <SettingsGroup title="Your data">
      <StorageRow />
      <BackupRow />
      <RestoreRow />
      <ReminderRow />
    </SettingsGroup>
  );
}
