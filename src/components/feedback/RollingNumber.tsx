import { useRef } from "react";

/**
 * A number that rolls up into place when it grows (down when it shrinks), like an
 * odometer. The first render doesn't move.
 */
export function RollingNumber({ value, className }: { value: number; className?: string }) {
  const prev = useRef(value);
  const dir = useRef<"up" | "down" | null>(null);
  if (value !== prev.current) {
    dir.current = value > prev.current ? "up" : "down";
    prev.current = value;
  }
  return (
    <span className={`inline-flex overflow-hidden align-bottom ${className ?? ""}`}>
      <span
        key={value}
        className={
          dir.current === "up" ? "fb-roll-up" : dir.current === "down" ? "fb-roll-down" : ""
        }
      >
        {value}
      </span>
    </span>
  );
}
