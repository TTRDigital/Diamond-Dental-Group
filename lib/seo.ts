import type { Metadata } from "next";
import type { Img, Seo } from "@/lib/types";
import { images } from "@/lib/data/images";
import { overrideFor } from "@/lib/seo-overrides";

const SITE_NAME = "Diamond Dental Group";

/**
 * One place for title, description, canonical, Open Graph and Twitter tags. Titles are used as written (same as the live site).
 * What seo/overrides.json holds for the page wins over the page's own.
 */
export function pageMetadata(own: Seo, path: string, fallbackImage?: Img): Metadata {
  const override = overrideFor(path);
  const seo = { ...own, title: override.title || own.title, description: override.description || own.description };
  const canonical = override.canonical || path;
  const image = seo.image ?? fallbackImage ?? images.storefront;
  const og = { url: image.src, width: image.width, height: image.height, alt: image.alt };
  return {
    title: { absolute: seo.title },
    description: seo.description || undefined,
    alternates: { canonical },
    robots: seo.noIndex ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", url: canonical, title: seo.title, description: seo.description || undefined, images: [og] },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description || undefined, images: [image.src] },
  };
}
