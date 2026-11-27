import { createFileRoute, redirect } from "@tanstack/react-router";

// Today moved to "/". Old links, bookmarks and installed shortcuts still land there.
export const Route = createFileRoute("/today")({
  beforeLoad: () => {
    throw redirect({ to: "/", replace: true });
  },
});
