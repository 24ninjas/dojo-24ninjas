import { useRef } from "react";

/**
 * A number that goes up by one each time `value` rises after the first render. Use it
 * as a React key (or to gate a class) so a "pop" plays on real progress, never on load.
 */
export function useRise(value: number) {
  const prev = useRef(value);
  const count = useRef(0);
  if (value > prev.current) count.current += 1;
  prev.current = value;
  return count.current;
}
