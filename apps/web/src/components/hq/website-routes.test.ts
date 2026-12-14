import assert from "node:assert/strict";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import nextConfig from "../../../next.config";
import { ARTICLE_SLUGS } from "../../data/learningCenter/slugs";
import { canOpenWebsitePage, pageMatchesQuery, WEBSITE_ROUTES } from "./website-routes";

const app = fileURLToPath(new URL("../../app/", import.meta.url));
const catalog = Object.values(WEBSITE_ROUTES).flat();
const paths = new Set(catalog.map((page) => page.path));

function pagePaths(dir: string, prefix = ""): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      if (entry.name.startsWith("_") || entry.name.startsWith("@")) return [];
      const path = entry.name.startsWith("(") ? prefix : `${prefix}/${entry.name}`;
      return pagePaths(join(dir, entry.name), path);
    }
    return /^page\.[jt]sx?$/.test(entry.name) ? [prefix || "/"] : [];
  });
}

test("the directory covers every app page and each concrete Learning Center article", () => {
  const expected = new Set([
    ...pagePaths(app).flatMap((path) => path === "/learning-center/[slug]"
      ? Object.values(ARTICLE_SLUGS).map((slug) => `/learning-center/${slug}`)
      : [path]),
    "/claims-clinic-outreach", // Staff UI is served by a route handler.
  ]);
  const pages = catalog.filter((page) =>
    ["Page", "Flow", "Template", "Preview"].includes(page.kind) && page.path !== "/:l([a-z0-9])");
  assert.deepEqual(new Set(pages.map((page) => page.path)), expected);
  assert.equal(paths.size, catalog.length, "each URL has exactly one owning office");
});

test("all configured path redirects and short links are listed with their destinations", async () => {
  const redirects = await nextConfig.redirects?.() ?? [];
  const rewrites = await nextConfig.rewrites?.() ?? [];
  assert.ok(Array.isArray(rewrites));
  const rules = [...redirects.filter((rule) => !rule.has), ...rewrites];
  for (const { source, destination } of rules) {
    const route = catalog.find((page) => page.path === source);
    assert.ok(route, source);
    if (source.includes(":")) {
      assert.equal(route.kind, "Template");
      assert.equal(canOpenWebsitePage(route), false);
    } else {
      assert.equal(route.destination, destination);
      assert.equal(canOpenWebsitePage(route), true);
    }
  }
  assert.equal(catalog.filter((route) => route.kind === "Redirect" || route.kind === "Short link").length, rules.length - 1);
});

test("downloads exist and templates, auth flows, and preview paths are not openable", () => {
  for (const page of catalog) {
    assert.match(page.path, /^\/(?!\/)/);
    if (page.kind === "Download") {
      assert.ok(existsSync(fileURLToPath(new URL(`../../../public${page.path}`, import.meta.url))), page.path);
    }
    if (page.path.includes("[") || page.access === "Invite" || page.access === "Local" || page.kind === "Flow") {
      assert.equal(canOpenWebsitePage(page), false, page.path);
    }
  }
});

test("the directory finds routes by path, full URL, access, and redirect destination", () => {
  const alias = WEBSITE_ROUTES["clinic-demo"].find((page) => page.path === "/demo")!;
  assert.ok(pageMatchesQuery(alias, "https://claimsaverplus.com/demo?utm_campaign=clinic", "Clinic Demo Suite"));
  assert.ok(pageMatchesQuery(alias, "public short link /clinic-demo", "Clinic Demo Suite"));
  assert.ok(!pageMatchesQuery(alias, "owner", "Clinic Demo Suite"));
  assert.ok(WEBSITE_ROUTES["admin-console"].some((page) => pageMatchesQuery(page, "owner audit", "Admin Console")));
});
