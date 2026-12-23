// Vercel build for the ad pages: reads each page's content from Sanity (document type landingPage) and writes
// public/<slug>/index.html. The built-in content (content/*.json) is the fallback, so a missing document, an empty
// field, a Sanity outage or a bad value never breaks the build or blanks a page. This script always exits 0.
import { mkdirSync, writeFileSync } from "node:fs";
import { SEARCH_SLUGS, SLUGS, fallbackFor } from "./fallback.mjs";
import { overlay } from "./merge.mjs";
import { renderPage } from "./render.mjs";
import { renderSearchPage } from "./render-search.mjs";
import { fetchLandingPage } from "./sanity.mjs";

// What every finished page must still contain: the lead form, the conversion container and the page title.
const MUST_HAVE = ['id="lead-form"', "GTM-M664LDQG", "<title>", 'name="consent"', "data-open-lead"];
// What no offer or implant page may say (Kia, Dec 7, #22): no grand opening, only one phone number, no financing. A page built
// from Sanity that has any of these is not used; the built-in content ships instead, with a warning in the build log.
// The replaced offers (Dec 17: the special is $99 and whitening $250 OFF) are refused the same way, so an old Sanity document
// can't bring them back.
const MUST_NOT = [/grand\s+opening/i, /755[\s.-]*4769/, /financ/i, /\$(49|276)\b/, /\$300 OFF/i];

for (const slug of SLUGS) {
  const base = fallbackFor(slug);
  let html = renderPage(base), from = "built-in content";
  try {
    const doc = await fetchLandingPage(slug);
    if (doc) {
      const merged = { ...overlay(base, doc), gtm: base.gtm }; // the tracking container is not editable
      if (base.membership === null && !doc.membership) merged.membership = null;
      const out = renderPage(merged);
      const bad = MUST_NOT.filter((r) => r.test(out));
      if (bad.length) console.warn(`[${slug}] WARNING: Sanity content has forbidden words (${bad.join(", ")}); using built-in content`);
      else if (MUST_HAVE.every((m) => out.includes(m))) { html = out; from = "Sanity (empty fields from built-in)"; }
      else console.warn(`[${slug}] Sanity content failed the page check; using built-in content`);
    } else from = "built-in content (no Sanity document yet)";
  } catch (e) {
    console.warn(`[${slug}] Sanity not read (${e.message}); using built-in content`);
  }
  const left = MUST_NOT.filter((r) => r.test(html));
  if (left.length) console.warn(`[${slug}] WARNING: built-in content has forbidden words (${left.join(", ")}); fix content/${slug}.json`);
  mkdirSync(new URL(`../public/${slug}/`, import.meta.url), { recursive: true });
  writeFileSync(new URL(`../public/${slug}/index.html`, import.meta.url), html);
  console.log(`[${slug}] built from ${from}`);
}

// Search ad pages (TTR-3772): /no-insurance and /implant-cost, built from content/<slug>.json only (no Sanity document
// yet). The price range on /implant-cost stays hidden until its content flag is on and it has real rows.
const MUST_NOT_SEARCH = [/grand\s+opening/i, /755[\s.-]*4769/, /financ/i, /—/, /licensed|certified/i];
for (const slug of SEARCH_SLUGS) {
  const html = renderSearchPage(fallbackFor(slug));
  const missing = MUST_HAVE.filter((m) => !html.includes(m));
  const bad = MUST_NOT_SEARCH.filter((r) => r.test(html));
  if (missing.length || bad.length) console.warn(`[${slug}] WARNING: page check: missing ${missing.join(", ") || "none"}; forbidden ${bad.join(", ") || "none"}`);
  mkdirSync(new URL(`../public/${slug}/`, import.meta.url), { recursive: true });
  writeFileSync(new URL(`../public/${slug}/index.html`, import.meta.url), html);
  console.log(`[${slug}] built from built-in content`);
}
