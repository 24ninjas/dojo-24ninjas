import { useRef, useState } from "react";
import { format } from "date-fns";
import { ShieldCheck, Trash2 } from "lucide-react";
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
  clearAll,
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

/** Deletes everything Dojo keeps on this device, after a clear warning. */
function ClearAllRow() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const clear = async () => {
    setBusy(true);
    try {
      await clearAll();
      // Start fresh: reload so every screen, timer and cache begins from empty.
      window.location.assign("/");
    } catch {
      toast.error("Could not clear your data. Nothing was deleted.");
      setBusy(false);
      setOpen(false);
    }
  };
  return (
    <SettingsRow
      label={<span className="text-destructive">Clear all data</span>}
      hint="Delete everything Dojo saved on this device"
    >
      <Button
        variant="outline"
        size="sm"
        className="border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive"
        onClick={() => setOpen(true)}
      >
        <Trash2 size={15} strokeWidth={2} aria-hidden /> Clear
      </Button>
      <AlertDialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px]">
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle>Delete all your data?</AlertDialogTitle>
            <AlertDialogDescription>
              Your goals, tasks, habits, revisions, focus history and settings will be deleted from
              this device. This can't be undone. Back up first if you might want it later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="mt-0" disabled={busy}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={(e) => {
                e.preventDefault(); // keep the dialog open until the reload
                void clear();
              }}
            >
              Delete everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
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
      <ClearAllRow />
    </SettingsGroup>
  );
}
