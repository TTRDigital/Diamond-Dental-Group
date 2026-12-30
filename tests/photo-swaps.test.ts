// Photo and word swaps (TTR-6194, TTR-6225): only what the page shows changes; headings, buttons, prices, questions and answers, reviews and SEO (and so the
// JSON-LD) keep the built-in copy; each swapped photo says which swap it is; the seed plan lists the built-in photos each page shows.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { applySwaps, applyPhotoSwaps, applyTextSwaps, swapsFromCms, photosOn, ttrAttr, NO_SWAPS } from "../lib/photo-swaps.ts";
import { fallbackHome, fallbackServicesHub } from "../lib/data/pages.ts";

const img = (src: string) => ({ src, alt: "Built-in", width: 800, height: 600 });
const SWAP = { src: "https://cdn.sanity.io/images/p/d/abc-1600x1200.webp", alt: "", width: 1600, height: 1200 };
const page = {
  hero: { heading: "Implants that last a lifetime", sub: "Gentle care for every patient", image: img("/images/office/storefront.jpg"), button: { label: "Book now", href: "/contact/" } },
  whatItIs: ["Dental implants replace missing teeth for good.", "Short line"],
  body: [{ style: "h2", text: "Dental implants replace missing teeth for good." }, { style: "p", text: "Dental implants replace missing teeth for good. Ask us how." }],
  offer: { amount: "$500", title: "Dental implants replace missing teeth for good." },
  faqs: [{ question: "Do implants hurt?", answer: "Dental implants replace missing teeth for good." }],
  seo: { title: "Implants", description: "Dental implants replace missing teeth for good.", image: img("/images/office/storefront.jpg") },
};

test("the photoSwaps document as the page reads it; anything unusable is left out", () => {
  const toImg = (v: Record<string, unknown>) => (v.asset ? SWAP : null);
  const s = swapsFromCms({ swaps: [{ _key: "sw1", from: "/images/office/storefront.jpg", image: { asset: { _ref: "x" } } }, { _key: "sw2", from: "/images/x.jpg", image: {} }, { from: "/y.jpg" }],
    textSwaps: [{ _key: "tx1", from: "Dental implants replace missing teeth for good.", text: "  Implants   replace missing teeth. " }, { _key: "tx2", from: "Too short", text: "x" }] }, toImg);
  assert.deepEqual(s.photos.map((p) => [p.key, p.from]), [["sw1", "/images/office/storefront.jpg"]]);
  assert.deepEqual(s.words.map((w) => [w.key, w.text]), [["tx1", "Implants replace missing teeth."]]);
  assert.deepEqual(swapsFromCms(null, toImg), NO_SWAPS);
});

test("a swapped photo shows the new picture with its place for the editing bar; the share image (SEO) keeps the built-in one", () => {
  const out = applyPhotoSwaps(page, [{ key: "sw1", from: "/images/office/storefront.jpg", image: SWAP }]);
  assert.equal(out.hero.image.src, SWAP.src);
  assert.equal(out.hero.image.alt, "Built-in", "the built-in alt text unless the swap has its own");
  assert.equal((out.hero.image as { ttrField?: string }).ttrField, 'swaps[_key=="sw1"].image');
  assert.deepEqual(ttrAttr(out.hero.image), { "data-ttr-field": 'swaps[_key=="sw1"].image' });
  assert.deepEqual(ttrAttr(page.hero.image), {}, "nothing on a photo that isn't swapped");
  assert.equal(out.seo.image.src, "/images/office/storefront.jpg");
});

test("words change only in body paragraphs and lists: never a heading, sub line, button, price line, question, answer or SEO field", () => {
  const out = applyTextSwaps(page, [{ key: "tx1", from: "Dental implants replace missing teeth for good.", text: "Implants replace missing teeth." }]);
  assert.equal(out.whatItIs[0], "Implants replace missing teeth.");
  assert.equal(out.body[1].text, "Implants replace missing teeth. Ask us how.");
  assert.equal(out.body[0].text, "Dental implants replace missing teeth for good.", "a rich text heading stays");
  assert.equal(out.offer.title, "Dental implants replace missing teeth for good.");
  assert.equal(out.faqs[0].answer, "Dental implants replace missing teeth for good.", "FAQ answers feed the FAQPage schema");
  assert.equal(out.seo.description, "Dental implants replace missing teeth for good.");
  assert.equal(out.hero.heading, page.hero.heading);
});

test("no swaps: the page is exactly as built", () => {
  assert.deepEqual(applySwaps(fallbackHome, NO_SWAPS), fallbackHome);
  assert.deepEqual(applySwaps(fallbackHome, { photos: [{ key: "z", from: "/images/none.jpg", image: SWAP }], words: [{ key: "t", from: "words that are on no page at all", text: "x y z" }] }), fallbackHome,
    "a swap whose photo or words aren't on the page changes nothing");
});

test("the seed plan lists the built-in photos each page's content shows, and is up to date", () => {
  assert.deepEqual(photosOn(page), ["/images/office/storefront.jpg"], "never the SEO share image on its own");
  const plan = JSON.parse(readFileSync("content/photo-swaps-plan.json", "utf8")) as Record<string, { from: string; file: string }[]>;
  assert.ok(plan["/"]?.length, "the home page is in the plan");
  assert.deepEqual(plan["/"].map((p) => p.from).slice(0, 3), photosOn(fallbackHome, fallbackServicesHub).slice(0, 3));
  for (const list of Object.values(plan)) for (const p of list) assert.ok(p.from.startsWith("/images/") && p.from === p.file);
});
