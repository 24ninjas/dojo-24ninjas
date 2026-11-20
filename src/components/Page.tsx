import type { ReactNode } from "react";

export function Page({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <main className="mx-auto max-w-md px-5 pt-8 pb-28">
      <h1 className="font-heading text-3xl font-bold">{title}</h1>
      {children ?? <p className="mt-3 text-muted-foreground">Coming soon.</p>}
    </main>
  );
}
