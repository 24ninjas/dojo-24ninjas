import { cn } from "@/lib/utils";

/**
 * A ring that fills itself in, then a check that draws inside it. With `animate` off it
 * shows the finished mark at once (for things that were already done on load).
 */
export function RingCheck({
  size = 20,
  animate = true,
  className,
}: {
  size?: number;
  animate?: boolean;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("shrink-0 stroke-current", className)}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        pathLength={1}
        transform="rotate(-90 12 12)"
        className={animate ? "fb-draw" : "fb-drawn"}
      />
      <path
        d="M7.5 12.4l3 2.9 6-6.3"
        pathLength={1}
        className={animate ? "fb-draw fb-draw-late" : "fb-drawn"}
      />
    </svg>
  );
}
