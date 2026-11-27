/** The Dojo mark: two rings and a dot in moss and brown. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 30 30">
      <circle cx="15" cy="15" r="13" fill="none" className="stroke-primary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="8.5" fill="none" className="stroke-secondary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="3.5" className="fill-secondary" />
    </svg>
  );
}
