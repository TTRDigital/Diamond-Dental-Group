/*
 * Page additions (Sanity type "pageAddition", sanity/schemaTypes/pageAddition.ts; TTR-3983, ported from the Alpha, Ideal and
 * Beverly Hills sites, same field names). TTR OS fixes a page it cannot edit as text by saving an addition for the page's
 * address. Made for the posts whose H1 and opening words are built in code (the two built-in posts in lib/data/posts.ts
 * that have no Sanity document), and it works the same on a post published in /cms. The site applies it on top of the
 * post's own copy:
 * - the H1 text replaced (`h1`, the post's title);
 * - one sentence in the opening words changed (`firstSentence` {from, to}, matched on the visible words, also across
 *   **bold** and [link](/path/) marks; not found: nothing changes, so a stale draft never garbles the page);
 * - a sentence put in front of the opening words (`leadSentence`, after any italic byline or leading H2);
 * - sections added (`sections[]` {heading, body, bullets, cards}), joined into the article before its questions or its
 *   closing call to action.
 * Nothing changes on the live site until an addition is published (lib/content.ts getPageAddition reads published
 * documents only; a signed TTR OS preview reads the draft). Pure (no Next.js imports) so the tests load it.
 *
 * Text here is the site's block format (lib/types.ts RichBlock): paragraphs, "h2" headings and lists, with **bold** and
 * [words](/path/) links inside (components/ui/RichText.tsx Inline).
 */
import type { RichBlock } from "./types.ts";

type PtSpan = { _type?: string; text?: string | null; marks?: string[] | null };
type PtBlock = { _type?: string; style?: string | null; listItem?: string | null; children?: PtSpan[] | null; markDefs?: { _key?: string; _type?: string; href?: string | null }[] | null };

type SectionDoc = {
  _key?: string | null;
  heading?: string | null;
  /** Portable Text (as TTR OS writes it) or plain paragraph strings. */
  body?: unknown;
  bullets?: (string | null)[] | null;
  cards?: { _key?: string | null; title?: string | null; text?: string | null; href?: string | null }[] | null;
};

/** An addition to an existing page (Sanity type "pageAddition"). */
export type PageAdditionDoc = {
  _id?: string;
  path?: string | null;
  h1?: string | null;
  /** In the page's opening words, the exact visible text `from` becomes `to`. Not found: nothing changes. */
  firstSentence?: { from?: string | null; to?: string | null } | null;
  /** A new sentence shown in front of the page's opening words, which stay. */
  leadSentence?: string | null;
  sections?: SectionDoc[] | null;
};

/** GROQ projection for a page addition. */
export const PAGE_ADDITION_FIELDS = `{ _id, path, h1, firstSentence{ from, to }, leadSentence, sections[]{ _key, heading, body, bullets, cards[]{ _key, title, text, href } } }`;
/** The addition for `$path`, newest first. Published only on the live site; in a preview the drafts perspective puts drafts first. */
export const PAGE_ADDITION_QUERY = `*[_type == "pageAddition" && path == $path] | order(_updatedAt desc)[0]${PAGE_ADDITION_FIELDS}`;

/** A page address as the additions store it: "/", or "/a/b/" with both slashes. */
export function additionPath(path: string): string {
  const p = `/${path.replace(/^\/+|\/+$/g, "")}/`;
  return p === "//" ? "/" : p;
}

/** A link the site can show: a page on this site, or a full https address. */
const SITE_PATH = /^\/([a-z0-9-]+\/)*$/;
const okHref = (href: string) => SITE_PATH.test(href) || /^https:\/\/[^\s()]+$/.test(href);

/** Plain words for a sentence typed by TTR OS: no markup, one line. */
const plainWords = (s: string) => s.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

/** An italic byline ("*By Dr. Akram Nikpour*" or "_By ..._"), or a plain "By <Name>" line ("By Dr. Akram Nikpour, DDS"). */
const isByline = (p: string) =>
  /^([*_])By\s[^*_]*\1$/.test(p.trim()) || /^By\s+(Dr\.\s+)?[A-Z][\w.'-]*(\s+[A-Z][\w.'-]*){0,4}(,\s*[A-Z][A-Za-z.,\s]*)?$/.test(p.trim());

/* ---------------- sections ---------------- */

/** One Portable Text block's text with its marks: strong as **bold**, a link as [words](/path/) (a link wins over bold). */
function ptText(b: PtBlock): string {
  const defs = new Map((b.markDefs ?? []).map((d) => [d?._key ?? "", d]));
  return (b.children ?? [])
    .map((c) => {
      const text = String(c?.text ?? "").replace(/\*\*/g, "");
      if (!text.trim()) return text;
      const marks = c?.marks ?? [];
      const link = marks.map((m) => defs.get(m)).find((d) => d?._type === "link" && okHref(String(d.href ?? "").trim()));
      if (link) return `[${text.replace(/[[\]]/g, "")}](${String(link.href).trim()})`;
      return marks.includes("strong") ? `**${text}**` : text;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

/** A section's body as blocks: plain strings are paragraphs; Portable Text paragraphs, headings (as bold lines) and lists. */
function bodyBlocks(body: unknown): RichBlock[] {
  const out: RichBlock[] = [];
  for (const raw of Array.isArray(body) ? body : []) {
    if (typeof raw === "string") {
      if (raw.trim()) out.push({ style: "p", text: raw.replace(/\s+/g, " ").trim() });
      continue;
    }
    const b = raw as PtBlock;
    if (!b || typeof b !== "object" || (b._type && b._type !== "block")) continue;
    const text = ptText(b);
    if (!text) continue;
    if (b.listItem === "bullet" || b.listItem === "number") {
      const style = b.listItem === "number" ? "ol" : "ul";
      const last = out[out.length - 1];
      if (last && last.style === style) last.items.push(text);
      else out.push({ style, items: [text] });
    } else if (b.style && /^h[1-6]$/.test(b.style)) out.push({ style: "p", text: `**${plainWords(text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1"))}**` });
    else out.push({ style: "p", text });
  }
  return out;
}

/** The addition's sections as blocks: an "h2" heading, its text, its bullets as a list, its cards as a list of "title: text". */
export function sectionBlocks(list: SectionDoc[] | null | undefined): RichBlock[][] {
  const out: RichBlock[][] = [];
  for (const s of list ?? []) {
    const heading = plainWords(String(s?.heading ?? ""));
    if (!heading) continue;
    const blocks: RichBlock[] = bodyBlocks(s.body);
    const bullets = (s.bullets ?? []).map((b) => plainWords(String(b ?? ""))).filter(Boolean);
    if (bullets.length) blocks.push({ style: "ul", items: bullets });
    const cards: string[] = [];
    for (const c of s.cards ?? []) {
      const title = plainWords(String(c?.title ?? "")).replace(/[[\]]/g, "");
      if (!title) continue;
      const href = String(c.href ?? "").trim();
      const text = plainWords(String(c.text ?? ""));
      const head = SITE_PATH.test(href) ? `[${title}](${href})` : `**${title}**`;
      cards.push(text ? `${head}: ${text}` : head);
    }
    if (cards.length) blocks.push({ style: "ul", items: cards });
    if (blocks.length) out.push([{ style: "h2", text: heading }, ...blocks]);
  }
  return out;
}

/** Does this addition change anything? */
export function hasAddition(doc: PageAdditionDoc | null | undefined): doc is PageAdditionDoc {
  return Boolean(
    doc &&
      (doc.h1?.trim() || doc.leadSentence?.trim() || (doc.firstSentence?.from?.trim() && doc.firstSentence.to?.trim()) || sectionBlocks(doc.sections).length),
  );
}

/* ---------------- text replacement across marks ---------------- */

type Span = { text: string; bold: boolean; href?: string };

/** One paragraph as the spans components/ui/RichText.tsx Inline shows: **bold** and [label](/link/), read left to right. */
export function spans(p: string): Span[] {
  const out: Span[] = [];
  const re = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of p.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: p.slice(last, at), bold: false });
    out.push(m[1] !== undefined ? { text: m[1], bold: true } : { text: m[2], bold: false, href: m[3] });
    last = at + m[0].length;
  }
  if (last < p.length) out.push({ text: p.slice(last), bold: false });
  return out;
}

const joinSpans = (list: Span[]) => list.map((s) => (s.href ? `[${s.text}](${s.href})` : s.bold && s.text.trim() ? `**${s.text}**` : s.text)).join("");

/**
 * Replaces the first `from` (visible words, whitespace runs count as one space) in one paragraph, also when it crosses bold
 * or link marks. Inside one span the span keeps its mark; across spans the words before and after keep theirs and the new
 * words go between them as plain text. Returns null when `from` is not in the paragraph.
 */
export function replaceInPara(p: string, from: string, to: string): string | null {
  const want = from.replace(/\s+/g, " ").trim();
  if (!want) return null;
  const list = spans(p);
  const chars: { ch: string; span: number; off: number }[] = [];
  list.forEach((s, si) => {
    for (let o = 0; o < s.text.length; o++) {
      const ch = /\s/.test(s.text[o]) ? " " : s.text[o];
      if (ch === " " && chars[chars.length - 1]?.ch === " ") continue;
      chars.push({ ch, span: si, off: o });
    }
  });
  const at = chars.map((c) => c.ch).join("").indexOf(want);
  if (at < 0) return null;
  const a = chars[at];
  const b = chars[at + want.length - 1];
  const words = plainWords(to);
  if (a.span === b.span) {
    const s = list[a.span];
    const text = s.text.slice(0, a.off) + (s.href ? words.replace(/[[\]]/g, "") : words) + s.text.slice(b.off + 1);
    return joinSpans(list.map((x, i) => (i === a.span ? { ...x, text } : x)));
  }
  const before = { ...list[a.span], text: list[a.span].text.slice(0, a.off) };
  const after = { ...list[b.span], text: list[b.span].text.slice(b.off + 1) };
  return joinSpans([...list.slice(0, a.span), before, { text: words, bold: false }, after, ...list.slice(b.span + 1)].filter((s) => s.text));
}

/* ---------------- opening words ---------------- */

/** Where the opening words start: the first paragraph that is not a heading, a list or an italic byline. -1: none. */
export function openingIndex(blocks: RichBlock[]): number {
  return blocks.findIndex((b) => b.style === "p" && b.text.trim() !== "" && !isByline(b.text));
}

/** The blocks with the addition's first-sentence change and lead sentence. Returns the same array when nothing applies. */
export function applyOpening(blocks: RichBlock[], add: PageAdditionDoc | null | undefined): RichBlock[] {
  if (!hasAddition(add)) return blocks;
  const start = openingIndex(blocks);
  if (start < 0) return blocks;
  let out = blocks;
  const from = add.firstSentence?.from?.trim();
  const to = add.firstSentence?.to?.trim();
  if (from && to) {
    for (let i = start; i < out.length; i++) {
      const b = out[i];
      if (b.style !== "p") continue;
      const next = replaceInPara(b.text, from, to);
      if (next === null) continue;
      out = out.map((x, j) => (j === i ? { style: "p", text: next } : x));
      break;
    }
  }
  const lead = plainWords(add.leadSentence ?? "");
  const first = out[start];
  if (lead && first.style === "p") out = out.map((x, j) => (j === start ? { style: "p", text: `${lead} ${first.text}` } : x));
  return out;
}

/* ---------------- service pages ---------------- */

/** The parts of a service page an addition can change (lib/types.ts Service): its H1 and its opening words. */
type ServiceCopy = { heading: string; headingSuffix: string; sub: string; whatItIs: string[] };

/**
 * A service page with the addition applied (TTR-6053). The H1 is `heading` + `headingSuffix`; an addition's `h1` replaces both.
 * The opening words are the line under the H1 (`sub`, the first paragraph after it) and then "What it is" (`whatItIs`):
 * `firstSentence` is matched across them in that order and `leadSentence` goes in front of the first one with words, the same
 * rules as a post (applyOpening). New sections come back as blocks for the page to print after "What it is", in its own design.
 * No addition, or nothing in it: the same service object and no sections.
 */
export function applyAdditionToService<S extends ServiceCopy>(sv: S, add: PageAdditionDoc | null | undefined): { service: S; sections: RichBlock[][] } {
  if (!hasAddition(add)) return { service: sv, sections: [] };
  const opening: RichBlock[] = [sv.sub, ...sv.whatItIs].map((text) => ({ style: "p", text }));
  const done = applyOpening(opening, add);
  const text = (b: RichBlock, was: string) => (b.style === "p" ? b.text : was);
  const h1 = add.h1?.trim();
  const service: S =
    done === opening && !h1
      ? sv
      : {
          ...sv,
          ...(h1 ? { heading: h1, headingSuffix: "" } : {}),
          sub: text(done[0], sv.sub),
          whatItIs: sv.whatItIs.map((p, i) => text(done[i + 1], p)),
        };
  return { service, sections: sectionBlocks(add.sections) };
}

/* ---------------- articles (blog posts) ---------------- */

/** The questions part, as lib/post-design.ts reads it: an "h2" that says so, or one holding two or more bold questions. */
const FAQ_HEADING = /^(frequently asked questions|faqs?)\b/i;
const QUESTION = /^\*\*[^*]+\?\*\*/;
const CLOSING = /\b(book|schedule|call|contact|appointment|request|ready to|talk with|visit us)\b/i;

/**
 * Where added sections join an article: before its questions, else before a short closing call to action (its last "h2"
 * part, a few lines asking to book or call), else at the end (the post's own call to action follows the article).
 */
export function closingIndex(body: RichBlock[]): number {
  const h2s = body.map((b, i) => (b.style === "h2" ? i : -1)).filter((i) => i >= 0);
  for (const at of h2s) {
    const end = h2s.find((i) => i > at) ?? body.length;
    const heading = body[at].style === "h2" ? (body[at] as { text: string }).text.trim() : "";
    const qs = body.slice(at + 1, end).filter((b) => b.style === "p" && QUESTION.test(b.text.trim()));
    if (FAQ_HEADING.test(heading) || qs.length >= 2) return at;
  }
  const last = h2s[h2s.length - 1];
  if (last > 0) {
    const tail = body.slice(last + 1);
    const text = tail.map((b) => (b.style === "p" || b.style === "h2" ? b.text : b.items.join(" "))).join(" ");
    if (tail.length <= 3 && tail.every((b) => b.style === "p") && CLOSING.test(text)) return last;
  }
  return body.length;
}

/** A post with the addition applied: the H1 is its title, the opening words its first paragraph, new sections join its text. */
export function applyAdditionToPost<P extends { title: string; body: RichBlock[] }>(post: P, add: PageAdditionDoc | null | undefined): P {
  if (!hasAddition(add)) return post;
  let body = applyOpening(post.body, add);
  const extra = sectionBlocks(add.sections).flat();
  if (extra.length) {
    const at = closingIndex(body);
    body = [...body.slice(0, at), ...extra, ...body.slice(at)];
  }
  return { ...post, title: add.h1?.trim() || post.title, body };
}

/** Raw GROQ result, made safe: anything that is not an addition object is null. */
export function asAddition(raw: unknown): PageAdditionDoc | null {
  return raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as PageAdditionDoc) : null;
}
