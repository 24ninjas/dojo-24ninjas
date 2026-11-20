import type { ReactNode } from "react";

/** A titled group of hairline-separated rows, as in the Settings mockup. */
export function SettingsGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-1.5 ml-1 font-sans text-xs leading-4 tracking-[0.1em] text-foreground/60 uppercase">
        {title}
      </h2>
      <div className="grid gap-px overflow-hidden rounded-[18px] border border-border bg-border">
        {children}
      </div>
    </section>
  );
}

type RowProps = { label: ReactNode; hint?: ReactNode; children?: ReactNode };

export function SettingsRow({ label, hint, children }: RowProps) {
  return (
    <div className="flex min-h-[52px] items-center gap-3 bg-background py-2 pr-2.5 pl-3.5">
      <div className="min-w-0 flex-1 text-sm leading-[1.35]">
        {label}
        {hint && <span className="mt-px block text-xs text-foreground/60">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

type SwitchRowProps = {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  checked: boolean;
  onChange: (on: boolean) => void;
};

/** A row that is one big tap target for an on/off switch. */
export function SwitchRow({ id, label, hint, checked, onChange }: SwitchRowProps) {
  return (
    <label
      htmlFor={id}
      className="relative flex min-h-[52px] cursor-pointer items-center gap-3 bg-background py-2 pr-3.5 pl-3.5 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset"
    >
      <span className="min-w-0 flex-1 text-sm leading-[1.35]">
        {label}
        {hint && <span className="mt-px block text-xs text-foreground/60">{hint}</span>}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="relative h-[26px] w-11 shrink-0 rounded-full bg-foreground/20 transition-colors peer-checked:bg-primary peer-checked:[&>span]:translate-x-[18px]"
      >
        <span className="absolute top-0.5 left-0.5 size-[22px] rounded-full bg-white transition-transform" />
      </span>
    </label>
  );
}
