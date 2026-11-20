import { useEffect, useState } from "react";
import { format } from "date-fns";

/**
 * Today's date as "Friday · 20 Nov", rendered only in the browser: the server runs in
 * UTC, so in India after 6:30 pm it would print yesterday's date.
 */
export function TodayDate({ className }: { className?: string }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => setText(format(new Date(), "EEEE · d MMM")), []);
  return <p className={className}>{text ?? " "}</p>;
}
