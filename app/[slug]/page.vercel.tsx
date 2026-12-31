import "../globals.css";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { ChevronDown, CircleCheck, Phone, Star } from "lucide-react";
import { getAbout, getCityPage, getCityPages, getServices, getServicesHub, getSiteSettings, type PtBlock } from "@/lib/content";
import { draftsOn } from "@/lib/sanity/fetch";
import { postAuthor } from "@/lib/author";
import { pageMetadata } from "@/lib/seo";
import { seoSchemaNodes } from "@/lib/schema";
import { absoluteUrl, siteUrl } from "@/lib/site";
import { headingId, photoFrame } from "@/lib/post-design";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SiteShell } from "@/components/layout/SiteShell";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageSchema } from "@/components/ui/PageSchema";
import { btnBase, btnGold } from "@/components/ui/Buttons";
import { GoogleReviews } from "@/components/sections/GoogleReviews";
import { BODY_LINK, P } from "@/components/blog/ArticleBody";

/*
 * City pages (Sanity `cityPage`, sanity/schemaTypes/cityPage.ts) at the site's top level: /family-dentist-roseville/.
 * TTR OS saves them as drafts; a draft shows only in Draft Mode (the signed /api/preview link, Vercel only) and is
 * always noindex there. A published page renders for everyone. Fixed pages (/about/, /services/ ...) win over this route.
 * Vercel build only (next.config.ts pageExtensions); the SiteGround static export does not include it.
 * It sits outside the (site) group and draws the site shell itself (as app/not-found.tsx does), so an address with no
 * page gets the root 404 with one header and footer, exactly as before this route existed.
 * No `dynamicParams = false` (as on the blog post page): a draft or a newly published page renders on demand on Vercel,
 * and an address with no page is a 404 through notFound().
 *
 * Layout (TTR-3312, Kia's direction Nov 30: calm and content-first, no big photos beside the text): the site's dark
 * hero (heading, byline, Book and phone), the home page's trust strip (without the review stars), then one centered
 * reading column: the first paragraph as a quiet "In short" card, each H2 as a section split by a thin divider, a FAQ
 * section (H3 questions) as an accordion, related services as plain text cards (the services the text links to, then
 * the home page's featured services) and the author box from the About page; then the gold Book band, the one band
 * on the page. Photos appear only where the page's own text has them. No words of its own, no FAQ or rating schema.
 */

export async function generateStaticParams() {
  return (await getCityPages()).map((p) => ({ slug: p.slug }));
}

const BRAND = /\s*[|–—-]\s*Diamond Dental(?: Group)?\s*$/i;
const blockText = (b: PtBlock) => (b.children ?? []).map((c) => c.text ?? "").join("").trim();

/** The page's H1: the body's own first H1 when it has one, else the title without the "| Diamond Dental Group" (or "| Diamond Dental") ending. */
function splitHeading(title: string, body: PtBlock[]): { h1: string; body: PtBlock[] } {
  const i = body.findIndex((b) => b._type === "block" && b.style === "h1");
  const first = i >= 0 && body.slice(0, i).every((b) => b._type === "block" && !blockText(b)) ? i : -1;
  const rest = first >= 0 ? body.filter((_, j) => j !== first) : body;
  // Any other H1 in the text reads as a section heading (one H1 per page).
  return { h1: first >= 0 ? blockText(body[first]) : title.replace(BRAND, "").trim() || title, body: rest.map((b) => (b.style === "h1" ? { ...b, style: "h2" } : b)) };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [p, draft] = await Promise.all([getCityPage((await params).slug), draftsOn()]);
  if (!p) return {};
  // A draft (or anything seen through the preview link) is never indexed.
  return pageMetadata({ ...p.seo, noIndex: p.seo.noIndex || draft }, p.path, p.image);
}

const H2 = "mb-5 scroll-mt-32 font-heading text-2xl font-bold leading-tight text-black md:text-[1.75rem]";
const H3 = "mb-4 mt-10 font-heading text-xl font-bold leading-snug text-black md:text-2xl";
const LIST = "my-7 space-y-3 text-[17px] leading-[1.7] text-gray-700 md:text-[18px]";

/** A link in the text: this site's own addresses (also written as full diamonddentalgroups.com URLs) stay on the site. */
function TextLink({ href, children }: { href?: string; children: React.ReactNode }) {
  const h = (href ?? "").trim();
  const own = h.match(/^https?:\/\/(?:www\.)?diamonddentalgroups\.com(\/[^\s]*)?$/i);
  const local = own ? own[1] || "/" : h;
  if (local.startsWith("/")) return <Link href={local} className={BODY_LINK}>{children}</Link>;
  if (!/^(https?:|mailto:|tel:)/i.test(local)) return <>{children}</>;
  return <a href={local} className={BODY_LINK} {...(/^https?:/i.test(local) ? { rel: "noopener" } : {})}>{children}</a>;
}

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className={P}>{children}</p>,
    h2: ({ children }) => <h2 className={H2}>{children}</h2>,
    h3: ({ children }) => <h3 className={H3}>{children}</h3>,
    h4: ({ children }) => <h4 className="mb-3 mt-8 font-heading text-lg font-bold text-black">{children}</h4>,
    blockquote: ({ children }) => <blockquote className="my-8 border-l-4 border-secondary pl-5 text-[17px] italic leading-[1.75] text-gray-700">{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul className={`blog-ul ${LIST}`}>{children}</ul>,
    number: ({ children }) => <ol className={`blog-ol ${LIST}`}>{children}</ol>,
  },
  marks: {
    strong: ({ children }) => <strong className="font-bold text-black">{children}</strong>,
    em: ({ children }) => <em>{children}</em>,
    link: ({ value, children }) => <TextLink href={(value as { href?: string } | undefined)?.href}>{children}</TextLink>,
  },
  types: {
    image: ({ value }) => {
      const img = (value as PtBlock).img;
      if (!img) return null;
      return (
        <figure className={`relative my-10 overflow-hidden rounded-2xl shadow-md ${photoFrame(img).aspect}`}>
          <Image src={img.src} alt={img.alt} fill loading="lazy" sizes="(min-width: 768px) 720px, 100vw" className={`object-cover ${photoFrame(img).position}`} />
        </figure>
      );
    },
  },
  // A block type this page does not know is left out instead of printing a warning box.
  unknownType: () => null,
};


const FAQ_HEADING = /^(frequently asked questions|faqs?|common questions)\b/i;

type Section = { id: string; heading: PtBlock; blocks: PtBlock[] };

/** The text before the first H2 (lead) and one section per H2, each with an anchor id from its heading. */
function sectionsOf(body: PtBlock[]): { lead: PtBlock[]; sections: Section[] } {
  const used = new Set<string>();
  const lead: PtBlock[] = [];
  const sections: Section[] = [];
  for (const b of body) {
    if (b._type === "block" && b.style === "h2" && blockText(b)) sections.push({ id: headingId(blockText(b), used), heading: b, blocks: [] });
    else (sections.length ? sections[sections.length - 1].blocks : lead).push(b);
  }
  return { lead, sections };
}

/** A FAQ section's questions: each H3 with the blocks under it (at least two questions, or it stays plain text). */
function faqItems(blocks: PtBlock[]): { intro: PtBlock[]; items: { q: string; a: PtBlock[] }[] } | null {
  const intro: PtBlock[] = [];
  const items: { q: string; a: PtBlock[] }[] = [];
  for (const b of blocks) {
    if (b._type === "block" && b.style === "h3" && blockText(b)) items.push({ q: blockText(b), a: [] });
    else if (items.length) items[items.length - 1].a.push(b);
    else intro.push(b);
  }
  return items.length >= 2 ? { intro, items } : null;
}


/** The service pages the text links to (/services/<slug>/, also as full diamonddentalgroups.com URLs), in order. */
function linkedServicePaths(body: PtBlock[]): string[] {
  const out: string[] = [];
  for (const b of body)
    for (const d of b.markDefs ?? []) {
      const m = (d.href ?? "").trim().match(/^(?:https?:\/\/(?:www\.)?diamonddentalgroups\.com)?(\/services\/[a-z0-9-]+\/?)$/i);
      if (m) {
        const path = m[1].endsWith("/") ? m[1] : `${m[1]}/`;
        if (!out.includes(path)) out.push(path);
      }
    }
  return out;
}

/* ---------- The service pages' own look (TTR-3659, TTR-3766: no new design; reference /services/dental-implants/) ---------- */

/** The service pages' text: 20px grey paragraphs, bold black H3s. */
const svcComponents: PortableTextComponents = {
  ...components,
  block: {
    h2: ({ children }) => <h2 className={H2}>{children}</h2>,
    h4: ({ children }) => <h4 className="mb-3 mt-8 font-heading text-lg font-bold text-black">{children}</h4>,
    blockquote: ({ children }) => <blockquote className="my-8 border-l-4 border-secondary pl-5 text-xl italic leading-relaxed text-gray-700">{children}</blockquote>,
    normal: ({ children }) => <p className="mb-6 text-xl leading-relaxed text-gray-600">{children}</p>,
    h3: ({ children }) => <h3 className="mb-4 mt-10 text-2xl font-bold text-black">{children}</h3>,
  },
  list: {
    bullet: ({ children }) => <ul className="mb-6 list-disc space-y-2 pl-6 text-xl leading-relaxed text-gray-600 marker:text-secondary">{children}</ul>,
    number: ({ children }) => <ol className="mb-6 list-decimal space-y-2 pl-6 text-xl leading-relaxed text-gray-600 marker:font-bold marker:text-black">{children}</ol>,
  },
};
const SvcBlocks = ({ blocks }: { blocks: PtBlock[] }) => (blocks.length ? <PortableText value={blocks as never} components={svcComponents} /> : null);

/** Runs of a section: short bullet lists become the service pages' check cards ("Is This Right for You?"); the rest is text. */
function runs(blocks: PtBlock[]): { cards: string[] | null; blocks: PtBlock[] }[] {
  const out: { cards: string[] | null; blocks: PtBlock[] }[] = [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b._type === "block" && b.listItem === "bullet") {
      const list: PtBlock[] = [];
      while (i < blocks.length && blocks[i]._type === "block" && blocks[i].listItem === "bullet") list.push(blocks[i++]);
      i--;
      // Cards only for short plain items (no links or bold lead-ins), as the service pages show them.
      const plain = list.every((x) => blockText(x).length <= 110 && !(x.markDefs ?? []).length && !(x.children ?? []).some((c) => (c.marks ?? []).length));
      if (plain && list.length >= 2) out.push({ cards: list.map(blockText), blocks: [] });
      else out.push({ cards: null, blocks: list });
      continue;
    }
    const last = out[out.length - 1];
    if (last && !last.cards) last.blocks.push(b);
    else out.push({ cards: null, blocks: [b] });
  }
  return out;
}

function SvcSection({ s, first }: { s: Section; first: boolean }) {
  const faq = FAQ_HEADING.test(blockText(s.heading)) ? faqItems(s.blocks) : null;
  return (
    <div data-reveal>
      <h2 id={s.id} className={first ? "mb-8 scroll-mt-32 text-4xl font-extrabold tracking-tight text-black" : "mb-8 scroll-mt-32 text-3xl font-extrabold text-black"}>
        {blockText(s.heading)}
      </h2>
      {faq ? (
        <>
          <SvcBlocks blocks={faq.intro} />
          <div className="w-full space-y-4">
            {faq.items.map((f, i) => (
              <details key={i} className="faq rounded-2xl border border-gray-200 bg-white px-6 transition-all open:shadow-md">
                <summary className="flex flex-1 items-center justify-between py-6 text-left text-lg font-bold text-black">
                  <h3>{f.q}</h3>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" aria-hidden="true" />
                </summary>
                <div className="overflow-hidden pb-2 [&_p]:text-lg">
                  <SvcBlocks blocks={f.a} />
                </div>
              </details>
            ))}
          </div>
        </>
      ) : (
        runs(s.blocks).map((r, i) =>
          r.cards ? (
            <ul key={i} className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {r.cards.map((it, j) => (
                <li key={j} className="group flex items-start rounded-2xl border border-gray-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
                  <div className="mr-4 rounded-xl bg-gray-50 p-3 transition-colors group-hover:bg-secondary/10">
                    <CircleCheck className="h-6 w-6 text-secondary" aria-hidden="true" />
                  </div>
                  <span className="pt-1 font-medium leading-snug text-gray-800">{it}</span>
                </li>
              ))}
            </ul>
          ) : (
            <SvcBlocks key={i} blocks={r.blocks} />
          ),
        )
      )}
    </div>
  );
}

export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, s, about, hub, services] = await Promise.all([getCityPage(slug), getSiteSettings(), getAbout(), getServicesHub(), getServices()]);
  if (!p) notFound();
  const { h1, body } = splitHeading(p.title, p.body);
  const author = postAuthor(p.author, about.dentist);
  const ownSchema = !!seoSchemaNodes(p.seo.schema);
  const t = hub.template;

  const { lead, sections } = sectionsOf(body);
  // The first paragraph is the banner's line under the H1, as a service page's "sub".
  const answer = lead[0]?._type === "block" && !lead[0].style?.match(/^h\d/) && !lead[0].listItem && blockText(lead[0]) ? lead[0] : undefined;
  const leadRest = answer ? lead.slice(1) : lead;

  // Banner photo: the page's own, else the banner of the first service page the text links to, else the general dentistry one.
  const linked = linkedServicePaths(p.body).map((href) => services.find((sv) => `/services/${sv.slug}/` === href)).filter((sv): sv is NonNullable<typeof sv> => !!sv);
  const words = `${p.slug} ${h1}`.toLowerCase();
  const topical = services.find((sv) => words.includes(sv.slug.replace(/-/g, " ")) || words.includes(sv.slug));
  const heroSv = linked[0] ?? topical ?? services.find((sv) => /general|cleaning|exam/.test(sv.slug)) ?? services[0];
  const hero = p.image ?? heroSv?.heroImage;

  return (
    <SiteShell>
      <Breadcrumbs
        jsonLd={!ownSchema}
        items={[
          { name: "Home", path: "/" },
          { name: h1, path: p.path },
        ]}
      />
      <PageSchema seo={p.seo} path={p.path} />
      {ownSchema ? null : (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "WebPage",
            "@id": absoluteUrl(p.path),
            url: absoluteUrl(p.path),
            name: h1,
            ...(p.seo.description ? { description: p.seo.description } : {}),
            inLanguage: "en-US",
            ...(p.seo.publishedTime ? { datePublished: p.seo.publishedTime } : {}),
            ...(p.seo.modifiedTime ? { dateModified: p.seo.modifiedTime } : {}),
            ...(hero ? { primaryImageOfPage: { "@type": "ImageObject", url: hero.src.startsWith("http") ? hero.src : absoluteUrl(hero.src) } } : {}),
            about: { "@id": `${siteUrl}/#dentist` },
            publisher: { "@type": "Dentist", "@id": `${siteUrl}/#dentist`, name: s.legalName },
            author: {
              "@type": "Person",
              name: author.name.replace(/^Dr\.?\s+/, ""),
              ...(/^Dr\.?\s+/.test(author.name) ? { honorificPrefix: "Dr." } : {}),
              ...(author.credential ? { honorificSuffix: author.credential } : {}),
              ...(author.jobTitle ? { jobTitle: author.jobTitle } : {}),
              ...(author.url ? { url: absoluteUrl(author.url) } : {}),
            },
          }}
        />
      )}
      <div className="bg-background font-sans pb-16" data-ttr-design="diamond-v2">
        {/* 1. The service pages' black banner: photo on the right half, badge, H1, the first paragraph, Book and phone. */}
        <section className="relative flex min-h-[80vh] items-center overflow-hidden bg-black">
          {hero ? (
            <div className="absolute inset-y-0 right-0 z-0 h-full w-full lg:w-1/2">
              <Image src={hero.src} alt={hero.alt} fill priority fetchPriority="high" sizes="(min-width: 1024px) 50vw, 100vw" className="h-full w-full object-cover opacity-40 mix-blend-luminosity lg:opacity-80" />
              <div className="absolute inset-0 bg-black/60 lg:bg-transparent" />
              <div className="absolute inset-0 hidden bg-gradient-to-r from-black via-black/60 to-transparent lg:block" />
            </div>
          ) : null}
          <div className="container relative z-10 mx-auto flex px-4">
            <div className="w-full pb-20 pt-32 lg:w-1/2 lg:pr-16">
              <div className="mb-6 inline-flex items-center space-x-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 backdrop-blur-md">
                <Star className="h-4 w-4 fill-secondary text-secondary" aria-hidden="true" />
                <span className="text-xs font-bold uppercase tracking-widest text-white">{t.badge}</span>
              </div>
              <h1 className="mb-6 text-4xl font-extrabold leading-[1.1] tracking-tight text-white md:text-5xl lg:text-6xl">{h1}</h1>
              {answer ? (
                <div className="mb-8 max-w-xl border-l-4 border-secondary pl-6 text-lg font-light leading-relaxed text-gray-300 [&_a]:text-secondary [&_p]:m-0 [&_p]:text-lg [&_p]:text-gray-300">
                  <PortableText value={[answer] as never} components={components} />
                </div>
              ) : null}
              <p className="mb-8 flex items-center gap-3 text-sm text-gray-300">
                {author.image ? <Image src={author.image.src} alt={author.image.alt || author.label} width={40} height={40} sizes="40px" className="h-10 w-10 rounded-full object-cover ring-2 ring-secondary" /> : null}
                <span>
                  By{" "}
                  {author.url ? (
                    <Link href={author.url} className="font-semibold text-white underline decoration-secondary/60 underline-offset-4 hover:text-secondary">
                      {author.label}
                    </Link>
                  ) : (
                    <span className="font-semibold text-white">{author.label}</span>
                  )}
                </span>
              </p>
              <div className="flex w-full flex-col gap-4 sm:flex-row">
                <Link href="/contact/" data-track="book_appointment" className={`${btnGold} rounded-xl px-8 py-7 text-lg font-extrabold shadow-[0_4px_14px_rgba(229,184,51,0.4)] transition-all hover:-translate-y-1`}>
                  {t.primaryButton}
                </Link>
                <a href={s.phoneHref} data-track="click_to_call" className={`${btnBase} h-10 rounded-xl border border-gray-200 bg-white px-8 py-7 text-lg font-bold text-black transition-colors hover:bg-gray-100 hover:text-black`}>
                  <Phone className="mr-3 h-5 w-5" aria-hidden="true" />
                  {s.phone}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 2. The text on the left two thirds; the service pages' "What to Expect" card beside it. */}
        {/* overflow-x-clip: the card's slide-in start position sits 24px right of the column and would make the page
            scroll sideways at 375px. clip (not hidden) keeps the card sticky. */}
        <section className="bg-animated-mesh relative overflow-x-clip py-24" data-anim>
          <div className="container mx-auto max-w-7xl px-4">
            <div className="flex flex-col gap-16 lg:flex-row">
              <div className="w-full min-w-0 space-y-20 lg:w-2/3">
                {leadRest.length ? (
                  <div data-reveal>
                    <SvcBlocks blocks={leadRest} />
                  </div>
                ) : null}
                {sections.map((sec, i) => (
                  <SvcSection key={sec.id} s={sec} first={i === 0} />
                ))}
              </div>
              <div className="w-full lg:w-1/3">
                <div className="sticky top-32 space-y-8">
                  <div data-reveal="left">
                    <div className="rounded-3xl border border-gray-100 bg-white p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                      <h2 className="mb-8 text-2xl font-bold text-black">{t.stepsHeading}</h2>
                      <ol className="relative space-y-8 before:absolute before:inset-0 before:ml-5 before:h-full before:w-0.5 before:-translate-x-px before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                        {t.steps.map((st, i) => (
                          <li key={st.title} className="group relative flex items-center">
                            <div className="relative z-10 mr-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-white bg-black font-bold text-secondary shadow-[0_1px_3px_0_rgb(0_0_0/0.1),0_1px_2px_-1px_rgb(0_0_0/0.1)]">{i + 1}</div>
                            <div className="w-full rounded-xl border border-gray-100 bg-gray-50 p-4 transition-colors group-hover:border-secondary/50">
                              <div className="font-bold text-black">{st.title}</div>
                              <div className="mt-1 text-sm text-gray-500">{st.text}</div>
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* The practice's real Google reviews (TTR-6238). */}
        <GoogleReviews tone="white" />

        {/* 3. The gold band. */}
        <section className="bg-secondary px-4 py-16 text-center">
          <div className="container mx-auto max-w-4xl" data-reveal>
            <h2 className="mb-8 text-3xl font-black tracking-tight text-black md:text-5xl">{t.ctaHeading}</h2>
            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/contact/" data-track="book_appointment" className={`${btnBase} h-10 rounded-xl bg-black px-10 py-7 text-lg font-bold text-white shadow-xl transition-transform hover:-translate-y-1 hover:bg-gray-900`}>
                {t.ctaButton}
              </Link>
              <a href={s.phoneHref} data-track="click_to_call" className={`${btnBase} h-10 rounded-xl border border-black bg-transparent px-10 py-7 text-lg font-bold text-black transition-colors hover:bg-black hover:text-white`}>
                {s.phone}
              </a>
            </div>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
