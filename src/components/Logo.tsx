/** The Dojo mark, as on 24ninjas.in: rings in moss, brown, moss, then a brown centre. */
export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 30 30">
      <circle cx="15" cy="15" r="13" fill="none" className="stroke-primary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="8.75" fill="none" className="stroke-secondary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="4.5" fill="none" className="stroke-primary" strokeWidth="2.5" />
      <circle cx="15" cy="15" r="1.6" className="fill-secondary" />
    </svg>
  );
}
