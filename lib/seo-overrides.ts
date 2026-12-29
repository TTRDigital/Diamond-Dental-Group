/**
 * SEO fields kept in this repo instead of the CMS (seo/overrides.json): title, description, canonical, structured data
 * and missing alt text, by page address. For the pages whose content is in the code, and for what the CMS doesn't hold.
 * TTR OS writes the file by pull request; an empty file changes nothing. Never the words, pictures or layout on a page.
 */
import file from "../seo/overrides.json" with { type: "json" };
import { pageKey } from "./page-key.ts";

type Node = Record<string, unknown>;
export type SeoOverride = {
  title?: string;
  description?: string;
  canonical?: string;
  /** All of the page's structured data as one JSON text: printed in place of every block the site prints on that page. */
  jsonLd?: string;
  /** Alt text by picture address, as the page prints it (or as the CMS stores it). */
  alt?: Record<string, string>;
};
export type SeoOverrides = { version: number; note?: string; pages: Record<string, SeoOverride> };

export const overrides: SeoOverrides = file;

/** The page's entry, with or without the slash at the end of its address. */
export function overrideFor(path: string, from: SeoOverrides = overrides): SeoOverride {
  const key = pageKey(path);
  return Object.entries(from.pages).find(([p]) => pageKey(p) === key)?.[1] ?? {};
}

const isNode = (v: unknown): v is Node => typeof v === "object" && v !== null && !Array.isArray(v);
/** A block names a schema.org @type itself, or holds an @graph whose every node does. */
const typed = (b: Node): boolean =>
  typeof b["@type"] === "string" || (Array.isArray(b["@type"]) && b["@type"].length > 0) || (Array.isArray(b["@graph"]) && b["@graph"].length > 0 && b["@graph"].every((n) => isNode(n) && typed(n)));

/** The structured data an entry holds, or null when it has none or it isn't valid: the page then keeps its own. */
export function overrideSchema(entry: SeoOverride): Node | Node[] | null {
  if (!entry.jsonLd) return null;
  try {
    const v: unknown = JSON.parse(entry.jsonLd);
    const blocks = Array.isArray(v) ? v : [v];
    // Each block on its own, since a page's list can mix single blocks and @graph ones.
    return blocks.length && blocks.every((b) => isNode(b) && typed(b)) ? (v as Node | Node[]) : null;
  } catch {
    return null;
  }
}

/** The pages (as pageKey) whose structured data comes from the file, so the site's own blocks stay off them. */
export const pagesWithSchema = (from: SeoOverrides = overrides): string[] =>
  Object.entries(from.pages).flatMap(([path, entry]) => (overrideSchema(entry) ? [pageKey(path)] : []));

/**
 * The same photo under any of its addresses: the original, the resized WebP copies (lib/image-loader.ts) and Sanity's
 * image CDN with or without its size settings.
 */
export function pictureKey(src: string): string {
  const clean = src.replace(/[?#].*$/, "");
  if (/^https?:\/\/cdn\.sanity\.io\//.test(clean)) return `sanity:${clean.replace(/^https?:\/\/cdn\.sanity\.io/, "")}`;
  const path = clean.replace(/^https?:\/\/[^/]+/, "");
  if (path.startsWith("/_img/")) return path.slice("/_img".length).replace(/-\d+\.webp$/, "");
  return path.startsWith("/images/") ? path.replace(/\.(jpe?g|png|webp)$/i, "") : path;
}

/**
 * Content with the file's alt text on the pictures ({ src, alt }) that have none (empty or missing). A picture's own
 * alt text always stays. By picture, not by page: the text says what the photo shows, wherever it is used.
 */
export function fillMissingAlt<T>(content: T, from: SeoOverrides = overrides): T {
  const texts = new Map(Object.values(from.pages).flatMap((e) => Object.entries(e.alt ?? {}).map(([src, alt]) => [pictureKey(src), alt] as const)));
  if (!texts.size) return content;
  const walk = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(walk);
    if (!isNode(v)) return v;
    const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    if (typeof out.src === "string" && !out.alt) {
      const alt = texts.get(pictureKey(out.src));
      if (alt) out.alt = alt;
    }
    return out;
  };
  return walk(content) as T;
}
