import { describe, expect, it } from "vitest";
import { getRouter } from "@/router";
import { tools } from "@/tools";
import {
  isSitemapRouteIncluded,
  sitemapPathForLocation,
  sitemapStaticPaths,
  sitemapXML,
} from "@/lib/sitemap";

describe("Dojo sitemap", () => {
  it("includes the homepage and tool directory as public discovery pages", () => {
    expect(sitemapStaticPaths(getRouter())).toEqual(["/", "/tools"]);
  });

  it("excludes personal settings and the old Today redirect", () => {
    const router = getRouter();
    expect(isSitemapRouteIncluded(router.routesById["/settings"])).toBe(false);
    expect(isSitemapRouteIncluded(router.routesById["/today"])).toBe(false);
    expect(sitemapStaticPaths(router)).not.toContain("/settings");
    expect(sitemapStaticPaths(router)).not.toContain("/today");
  });

  it("includes all five registered public tool pages", () => {
    const router = getRouter();
    const paths = tools.map((tool) =>
      sitemapPathForLocation(
        router,
        router.buildLocation({
          to: "/tools/$toolId",
          params: { toolId: tool.id },
          search: () => ({}),
          hash: "",
        }),
        "/tools/$toolId",
      ),
    );
    expect(paths).toEqual([
      "/tools/focus-timer",
      "/tools/goal-builder",
      "/tools/task-list",
      "/tools/habit-tracker",
      "/tools/revision-planner",
    ]);
  });

  it("uses the public domain and omits invented modification dates", () => {
    const xml = sitemapXML("https://dojo.24ninjas.in", [{ path: "/" }, { path: "/tools" }]);
    const document = new DOMParser().parseFromString(xml, "application/xml");
    expect(document.querySelector("parsererror")).toBeNull();
    expect([...document.querySelectorAll("loc")].map((entry) => entry.textContent)).toEqual([
      "https://dojo.24ninjas.in/",
      "https://dojo.24ninjas.in/tools",
    ]);
    expect(document.querySelector("lastmod")).toBeNull();
  });

  it("rejects external and query-bearing paths", () => {
    expect(() => sitemapXML("https://dojo.24ninjas.in", [{ path: "//other.example/" }])).toThrow(
      "Invalid sitemap path",
    );
    expect(() => sitemapXML("https://dojo.24ninjas.in", [{ path: "/tools?private=data" }])).toThrow(
      "Invalid sitemap path",
    );
  });
});
