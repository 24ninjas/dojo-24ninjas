import { useNavigate } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IOS_STEPS, MENU_STEPS, useInstall } from "@/lib/install";
import { useStored } from "@/lib/storage";
import { useTheme } from "@/lib/theme";
import { DEFAULT_PREFS, NS as FOCUS_NS, type FocusPrefs } from "@/tools/focus-timer/store";
import { useWelcomeSeen } from "@/lib/welcome";
import { useHapticsSetting, vibrate } from "@/lib/feedback";
import { SettingsGroup, SettingsRow, SwitchRow } from "./SettingsGroup";

function InstallRow() {
  const { state, prompt } = useInstall();
  const hint =
    state === "installed"
      ? "Opens like an app, works offline"
      : state === "ios"
        ? IOS_STEPS
        : state === "available"
          ? "Opens like an app, works offline"
          : MENU_STEPS;
  return (
    <SettingsRow label="Add Dojo to home screen" hint={hint}>
      {state === "installed" && (
        <span className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[13px] font-semibold text-primary-ink">
          <CircleCheck size={16} strokeWidth={2} aria-hidden /> Installed
        </span>
      )}
      {state === "available" && (
        <Button variant="outline" size="sm" onClick={() => void prompt()}>
          Install
        </Button>
      )}
    </SettingsRow>
  );
}

function WelcomeRow() {
  const [, setSeen] = useWelcomeSeen();
  const navigate = useNavigate();
  return (
    <SettingsRow label="Welcome tour" hint="What Dojo is and how each tool helps">
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          void setSeen(false);
          void navigate({ to: "/" });
        }}
      >
        Show
      </Button>
    </SettingsRow>
  );
}

export function AppSettings() {
  const { dark, setDark } = useTheme();
  const [haptics, setHaptics] = useHapticsSetting();
  return (
    <SettingsGroup title="App">
      <WelcomeRow />
      <SwitchRow id="dark" label="Dark mode" checked={dark} onChange={setDark} />
      <SwitchRow
        id="haptics"
        label="Vibrate on actions"
        hint="A light buzz when you tick something off (Android)"
        checked={haptics}
        onChange={(on) => {
          void setHaptics(on);
          if (on) vibrate("tick");
        }}
      />
      <InstallRow />
    </SettingsGroup>
  );
}

/** Focus Timer preferences, stored in the Focus Timer's own namespace. */
export function FocusSettings() {
  const [prefs, setPrefs] = useStored<FocusPrefs>(FOCUS_NS, "prefs", DEFAULT_PREFS);
  return (
    <SettingsGroup title="Focus Timer">
      <SwitchRow
        id="wake"
        label="Keep screen on"
        hint="During a focus session"
        checked={prefs.keepAwake}
        onChange={(on) => void setPrefs((p) => ({ ...p, keepAwake: on }))}
      />
      <SwitchRow
        id="sound"
        label="Sound and vibration"
        hint="When a session or break ends"
        checked={prefs.alerts}
        onChange={(on) => void setPrefs((p) => ({ ...p, alerts: on }))}
      />
    </SettingsGroup>
  );
}
