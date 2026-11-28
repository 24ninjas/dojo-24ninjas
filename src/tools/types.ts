import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";

/** Short "what and why" card behind each tool's bulb button (FR-03). */
export type ToolTip = {
  /** Technique name, e.g. "Pomodoro Technique". */
  title: string;
  /** Who and when, shown as a small caps line, e.g. "Francesco Cirillo · 1980s". */
  origin: string;
  /** About three lines: what to do and why it works. */
  body: string;
};

export type Tool = {
  /** Also the tool's storage namespace, so it must be unique and contain no "/". */
  id: string;
  name: string;
  icon: LucideIcon;
  tip: ToolTip;
  /** The tool's screen, below the shared header. Tools without one show "Coming soon". */
  Page?: ComponentType;
};
