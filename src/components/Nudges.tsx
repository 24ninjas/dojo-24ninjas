import { useState } from "react";
import { DownloadCloud, Smartphone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { IOS_STEPS, useInstall } from "@/lib/install";
import { useBackupReminder } from "@/lib/reminders";
import { META_NS, shareBackup, useStored } from "@/lib/storage";

function NudgeCard({
  icon,
  title,
  body,
  action,
  onDismiss,
  dismissLabel,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action?: React.ReactNode;
  onDismiss: () => void;
  dismissLabel: string;
}) {
  return (
    <section
      role="status"
      className="flex flex-col gap-2.5 rounded-[20px] border border-secondary py-3 pr-2 pl-4"
    >
      <div className="flex items-start gap-2.5">
        <span className="mt-0.5 shrink-0 text-secondary-ink">{icon}</span>
        <p className="flex-1 text-[13px] leading-normal">
          <strong className="font-semibold">{title}</strong> {body}
        </p>
        <button
          type="button"
          aria-label={dismissLabel}
          onClick={onDismiss}
          className="-mt-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground/60 active:bg-muted"
        >
          <X size={18} strokeWidth={2} aria-hidden />
        </button>
      </div>
      {action && <div className="pr-2 pl-7">{action}</div>}
    </section>
  );
}

/** "Time to back up" card (FR-11). Renders nothing when no reminder is due. */
export function BackupNudge() {
  const { reminder, snooze } = useBackupReminder();
  const [busy, setBusy] = useState(false);
  if (!reminder) return null;
  return (
    <NudgeCard
      icon={<DownloadCloud size={18} strokeWidth={2} aria-hidden />}
      title={reminder.title}
      body={reminder.body}
      dismissLabel="Remind me later"
      onDismiss={() => void snooze()}
      action={
        <Button
          variant="secondary"
          size="sm"
          className="h-11 px-4"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await shareBackup();
              if (r === "downloaded") toast.success("Backup saved to your downloads");
              else if (r === "shared") toast.success("Backup ready. Keep the file somewhere safe.");
            } catch {
              toast.error("Could not create the backup. Try again from Settings.");
            } finally {
              setBusy(false);
            }
          }}
        >
          Back up now
        </Button>
      }
    />
  );
}

/** "Add to home screen" card after the first real use (FR-13). */
export function InstallNudge() {
  const { state, prompt } = useInstall();
  const [firstUse] = useStored<string | null>(META_NS, "firstUseAt", null);
  const [dismissed, setDismissed, ready] = useStored("app", "installDismissed", false);
  if (!ready || dismissed || !firstUse || (state !== "available" && state !== "ios")) return null;
  return (
    <NudgeCard
      icon={<Smartphone size={18} strokeWidth={2} aria-hidden />}
      title="Add Dojo to your home screen."
      body={
        state === "ios"
          ? `It opens like an app and keeps your data safer. ${IOS_STEPS}`
          : "It opens like an app, works offline and keeps your data safer."
      }
      dismissLabel="Not now"
      onDismiss={() => void setDismissed(true)}
      action={
        state === "available" ? (
          <Button size="sm" className="h-11 px-4" onClick={() => void prompt()}>
            Install
          </Button>
        ) : undefined
      }
    />
  );
}
