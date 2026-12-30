/**
 * Photo swaps seed plan (TTR-6194, TTR-6225; the same shape as Alpha's and Capital's): for each built-in page, the site photos its content shows, in order,
 * from the same content the page applies its swaps to (app/(site)/... swapped(...)), so TTR OS can seed each page's photoSwaps document with them.
 * Read only; it writes content/photo-swaps-plan.json.
 *   node --experimental-strip-types --no-warnings scripts/photo-swaps-plan.ts
 */
import { writeFileSync } from "node:fs";
import { fallbackAbout, fallbackContact, fallbackHome, fallbackPatientCare, fallbackServicesHub } from "../lib/data/pages.ts";
import { fallbackServices } from "../lib/data/services.ts";
import { photosOn } from "../lib/photo-swaps.ts";

const pages: Record<string, unknown[]> = {
  "/": [fallbackHome, fallbackServicesHub],
  "/about/": [fallbackAbout, fallbackHome, fallbackServicesHub],
  "/patient-care/": [fallbackPatientCare],
  "/contact/": [fallbackContact, fallbackPatientCare, fallbackHome],
  "/services/": [fallbackServicesHub, fallbackServices],
  ...Object.fromEntries(fallbackServices.map((s) => [`/services/${s.slug}/`, [s, fallbackServicesHub, fallbackHome, fallbackServices]])),
};
const plan: Record<string, { from: string; file: string }[]> = {};
for (const [path, values] of Object.entries(pages)) {
  const photos = photosOn(...values);
  if (photos.length) plan[path] = photos.map((src) => ({ from: src, file: src }));
}
writeFileSync("content/photo-swaps-plan.json", JSON.stringify(plan, null, 1) + "\n");
console.log(`${Object.keys(plan).length} pages, ${Object.values(plan).reduce((n, l) => n + l.length, 0)} photos`);
