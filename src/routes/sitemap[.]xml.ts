import { createFileRoute } from "@tanstack/react-router";
import { getRouterInstance } from "@tanstack/react-start";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
  type SitemapEntry,
} from "@/lib/sitemap";
import { tools } from "@/tools";

const BASE_URL = "https://dojo.24ninjas.in";

export const Route = createFileRoute("/sitemap.xml")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: async () => {
        const router = await getRouterInstance();
        const entries: SitemapEntry[] = sitemapStaticPaths(router).map((path) => ({ path }));
        // Only registered public tools, never device-local goals, tasks or settings.
        const toolRouteId = "/tools/$toolId";
        if (isSitemapRouteIncluded(router.routesById[toolRouteId])) {
          for (const tool of tools) {
            const location = router.buildLocation({
              to: "/tools/$toolId",
              params: { toolId: tool.id },
              search: () => ({}),
              hash: "",
            });
            const path = sitemapPathForLocation(router, location, toolRouteId);
            if (path) entries.push({ path });
          }
        }
        if (entries.length === 0) {
          return new Response("No pages are included in this sitemap. Check route decisions.", {
            status: 404,
            headers: { "Cache-Control": "no-store" },
          });
        }
        return new Response(sitemapXML(BASE_URL, entries), {
          headers: { "Content-Type": "application/xml", "Cache-Control": "public, max-age=3600" },
        });
      },
    },
  },
});
