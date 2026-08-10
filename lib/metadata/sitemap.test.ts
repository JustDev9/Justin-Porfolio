import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

// Set env before module imports
const TEST_ORIGIN = "https://justindelrosario.dev";
vi.stubEnv("NEXT_PUBLIC_SITE_URL", TEST_ORIGIN);

import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { getCanonicalOrigin, SITE_URL } from "@/lib/metadata/site-config";

describe("sitemap", () => {
  it("returns entries for all 4 top-level routes", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain(`${TEST_ORIGIN}/`);
    expect(urls).toContain(`${TEST_ORIGIN}/work`);
    expect(urls).toContain(`${TEST_ORIGIN}/about`);
    expect(urls).toContain(`${TEST_ORIGIN}/contact`);
  });

  it("returns entries for all 3 published case studies", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    expect(urls).toContain(`${TEST_ORIGIN}/work/meowderer`);
    expect(urls).toContain(`${TEST_ORIGIN}/work/sandyfeet-reserve`);
    expect(urls).toContain(`${TEST_ORIGIN}/work/confidential-nda-project`);
  });

  it("total count is 7 (4 top-level + 3 case studies)", () => {
    const entries = sitemap();
    expect(entries).toHaveLength(7);
  });

  it("all URLs start with https://", () => {
    const entries = sitemap();
    for (const entry of entries) {
      expect(entry.url).toMatch(/^https:\/\//);
    }
  });

  it("all URLs use the canonical origin", () => {
    const entries = sitemap();
    for (const entry of entries) {
      expect(entry.url.startsWith(TEST_ORIGIN)).toBe(true);
    }
  });

  it("does NOT include template, not-found, or unpublished routes", () => {
    const entries = sitemap();
    const urls = entries.map((e) => e.url);

    for (const url of urls) {
      expect(url).not.toContain("not-found");
      expect(url).not.toContain("template");
      expect(url).not.toContain("_next");
      expect(url).not.toContain("api");
    }
  });

  it("home has weekly changeFrequency and priority 1.0", () => {
    const entries = sitemap();
    const home = entries.find((e) => e.url === `${TEST_ORIGIN}/`);
    expect(home).toBeDefined();
    expect(home!.changeFrequency).toBe("weekly");
    expect(home!.priority).toBe(1.0);
  });

  it("/work has priority 0.9", () => {
    const entries = sitemap();
    const work = entries.find((e) => e.url === `${TEST_ORIGIN}/work`);
    expect(work).toBeDefined();
    expect(work!.priority).toBe(0.9);
  });

  it("case study routes have priority 0.7", () => {
    const entries = sitemap();
    const caseStudies = entries.filter((e) => e.url.includes("/work/"));
    expect(caseStudies.length).toBeGreaterThan(0);
    for (const cs of caseStudies) {
      expect(cs.priority).toBe(0.7);
    }
  });
});

describe("robots", () => {
  it("allows indexing of all public routes", () => {
    const result = robots();
    expect(result.rules).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          userAgent: "*",
          allow: "/",
        }),
      ]),
    );
  });

  it("references the absolute sitemap URL", () => {
    const result = robots();
    expect(result.sitemap).toBe(`${TEST_ORIGIN}/sitemap.xml`);
  });

  it("sitemap URL starts with https://", () => {
    const result = robots();
    expect(result.sitemap).toMatch(/^https:\/\//);
  });
});

describe("site-config", () => {
  it("SITE_URL matches the canonical origin", () => {
    expect(SITE_URL).toBe(TEST_ORIGIN);
  });

  it("getCanonicalOrigin returns the origin without trailing slash", () => {
    const origin = getCanonicalOrigin();
    expect(origin).toBe(TEST_ORIGIN);
    expect(origin.endsWith("/")).toBe(false);
  });
});
