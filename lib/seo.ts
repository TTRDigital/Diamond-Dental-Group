import type { Metadata } from "next";
import type { Img, Seo } from "@/lib/types";
import { images } from "@/lib/data/images";

const SITE_NAME = "Diamond Dental Group";

/** One place for title, description, canonical, Open Graph and Twitter tags. Titles are used as written (same as the live site). */
/** Pure: a title that fits in 70 characters (TTR OS's title check and Google's display width, TTR-5659). A title typed in Sanity that runs
 *  over first loses the town after the practice name ("| Diamond Dental Group Roseville" becomes "| Diamond Dental Group"), then, if still
 *  over, the practice-name suffix itself. The words before the suffix never change. */
export function fitTitle(title: string): string {
  let t = String(title || "").trim();
  if (t.length > 70) t = t.replace(/\s*\|\s*Diamond Dental Group\s+Roseville(?:,\s*CA)?\s*$/i, " | Diamond Dental Group");
  if (t.length > 70) t = t.replace(/\s*\|\s*Diamond Dental(?: Group)?(?:\s+Roseville(?:,\s*CA)?)?\s*$/i, "");
  return t;
}

export function pageMetadata(seo: Seo, path: string, fallbackImage?: Img): Metadata {
  seo = { ...seo, title: fitTitle(seo.title) };
  const image = seo.image ?? fallbackImage ?? images.storefront;
  const og = { url: image.src, width: image.width, height: image.height, alt: image.alt };
  return {
    title: { absolute: seo.title },
    description: seo.description || undefined,
    alternates: { canonical: path },
    robots: seo.noIndex ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: path, title: seo.title, description: seo.description || undefined, images: [og] },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description || undefined, images: [image.src] },
  };
}
