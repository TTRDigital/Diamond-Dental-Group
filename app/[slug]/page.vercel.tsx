import "../globals.css";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { ArrowRight, ChevronDown, Phone } from "lucide-react";
import { getAbout, getCityPage, getCityPages, getHome, getServices, getServicesHub, getSiteSettings, type PtBlock } from "@/lib/content";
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
import { TrustStrip } from "@/components/sections/TrustStrip";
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


const EYEBROW = "text-xs font-bold uppercase tracking-wider text-gray-600";
const BTN_OUTLINE = `${btnBase} h-11 rounded-lg border-2 border-black px-5 text-sm font-bold text-black transition-all hover:-translate-y-0.5 hover:bg-black hover:text-white`;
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

const Blocks = ({ blocks }: { blocks: PtBlock[] }) => (blocks.length ? <PortableText value={blocks as never} components={components} /> : null);

/** One section, after a thin divider. A FAQ section is an accordion (as on the service pages); the answers stay in the HTML. */
function SectionBlock({ s, first }: { s: Section; first: boolean }) {
  const faq = FAQ_HEADING.test(blockText(s.heading)) ? faqItems(s.blocks) : null;
  return (
    <section aria-labelledby={s.id} className={first ? "mt-12" : "mt-12 border-t border-gray-200 pt-12"}>
      <h2 id={s.id} className={H2}>
        {blockText(s.heading)}
      </h2>
      {faq ? (
        <>
          <Blocks blocks={faq.intro} />
          <div className="space-y-3">
            {faq.items.map((f, i) => (
              <details key={i} className="faq rounded-2xl border border-gray-200 bg-white px-6 transition-all open:shadow-md">
                <summary className="flex flex-1 cursor-pointer items-center justify-between gap-4 py-5 text-left text-lg font-bold text-black">
                  <h3>{f.q}</h3>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-200" aria-hidden="true" />
                </summary>
                <div className="pb-2 [&>p:last-child]:mb-4">
                  <Blocks blocks={f.a} />
                </div>
              </details>
            ))}
          </div>
        </>
      ) : (
        <Blocks blocks={s.blocks} />
      )}
    </section>
  );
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

export default async function CityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, s, about, hub, home, services] = await Promise.all([getCityPage(slug), getSiteSettings(), getAbout(), getServicesHub(), getHome(), getServices()]);
  if (!p) notFound();
  const { h1, body } = splitHeading(p.title, p.body);
  const author = postAuthor(p.author, about.dentist);
  const ownSchema = !!seoSchemaNodes(p.seo.schema);
  const t = hub.template;

  const { lead, sections } = sectionsOf(body);
  const answer = lead[0]?._type === "block" && !lead[0].style?.match(/^h\d/) && !lead[0].listItem && blockText(lead[0]) ? lead[0] : undefined;
  const leadRest = answer ? lead.slice(1) : lead;

  // Related services: the service pages the text links to, then the home page's featured services, three in all.
  const linked = linkedServicePaths(p.body)
    .map((href) => services.find((sv) => `/services/${sv.slug}/` === href))
    .filter((sv): sv is NonNullable<typeof sv> => !!sv)
    .map((sv) => ({ href: `/services/${sv.slug}/`, title: sv.name, text: sv.sub }));
  const related = [...linked, ...home.featured.items.filter((f) => !linked.some((l) => l.href === f.href))].slice(0, 3);

  return (
    <SiteShell>
      <Breadcrumbs
        jsonLd={!ownSchema}
        items={[
          { name: "Home", path: "/" },
          { name: h1, path: p.path },
        ]}
      />
      <PageSchema seo={p.seo} />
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
            ...(p.image ? { primaryImageOfPage: { "@type": "ImageObject", url: p.image.src.startsWith("http") ? p.image.src : absoluteUrl(p.image.src) } } : {}),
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
      <article className="bg-white">
        {/* The site's dark band: heading, byline, Book and phone. No photo beside the text (Kia, Nov 30). */}
        <header className="relative overflow-hidden bg-black text-white">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a0a0a] via-[#161616] to-[#2a2000] opacity-90" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(229,184,51,0.16),transparent_55%)]" />
          <div className="relative z-10 mx-auto max-w-[720px] px-4 py-12 lg:py-16">
            <div>
              <h1 className="font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">{h1}</h1>
              <div className="mt-7 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 sm:inline-flex sm:pr-7">
                {author.image ? <Image src={author.image.src} alt={author.image.alt || author.label} width={56} height={56} sizes="56px" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-secondary" /> : null}
                <div className="text-sm leading-snug">
                  <span className="block font-semibold">
                    By{" "}
                    {author.url ? (
                      <Link href={author.url} className="underline decoration-secondary/60 underline-offset-4 transition-colors hover:text-secondary">
                        {author.label}
                      </Link>
                    ) : (
                      author.label
                    )}
                  </span>
                  {author.role ? <span className="mt-0.5 block text-white/70">{author.role}</span> : null}
                </div>
              </div>
              <div className="mt-8 flex flex-col gap-4 sm:flex-row">
                <Link href="/contact/" data-track="book_appointment" className={`${btnGold} rounded-lg px-8 py-6 text-lg font-bold shadow-[0_4px_14px_rgba(229,184,51,0.4)] transition-all hover:-translate-y-0.5`}>
                  {t.primaryButton}
                </Link>
                <a href={s.phoneHref} data-track="click_to_call" className="inline-flex items-center justify-center px-4 py-3 text-xl font-bold text-white transition-colors hover:text-secondary">
                  <Phone className="mr-2 h-5 w-5" aria-hidden="true" />
                  {s.phone}
                </a>
              </div>
            </div>
          </div>
        </header>

        <TrustStrip items={home.trust} noRatings className="py-6 md:py-8" />

        <div className="mx-auto max-w-[720px] px-4 py-12 md:py-16">
          {/* In short: the page's first paragraph, the direct answer, as a quiet card. */}
          {answer ? (
            <div className="rounded-2xl border border-gray-200 border-l-4 border-l-secondary bg-gray-50 px-6 py-6 md:px-8 md:py-7 [&>p]:mb-0 [&>p]:text-lg [&>p]:leading-[1.65] [&>p]:text-gray-900 md:[&>p]:text-[1.2rem]">
              <span className={`${EYEBROW} mb-2 block`}>In short</span>
              <PortableText value={[answer] as never} components={components} />
            </div>
          ) : null}
          {leadRest.length ? (
            <div className={answer ? "mt-10" : ""}>
              <Blocks blocks={leadRest} />
            </div>
          ) : null}
          {sections.map((sec, i) => (
            <SectionBlock key={sec.id} s={sec} first={i === 0 && !leadRest.length && !answer} />
          ))}

          {/* Related services: plain text cards. */}
          {related.length ? (
            <section aria-labelledby="related-services" className="mt-12 border-t border-gray-200 pt-12">
              <h2 id="related-services" className={H2}>
                Related services
              </h2>
              <ul className="space-y-3">
                {related.map((it) => (
                  <li key={it.href}>
                    <Link
                      href={it.href}
                      className="group flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white px-5 py-4 transition-all hover:border-secondary hover:shadow-md"
                    >
                      <span>
                        <span className="block font-heading text-lg font-bold text-black">{it.title}</span>
                        <span className="mt-1 block text-[15px] leading-relaxed text-gray-600">{it.text}</span>
                      </span>
                      <ArrowRight className="h-5 w-5 shrink-0 text-secondary transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
              <Link href={home.featured.buttonHref} className={`${BODY_LINK} mt-5 inline-block`}>
                {home.featured.button}
              </Link>
            </section>
          ) : null}

          {/* About the author, in the About page's own words (as on the blog). */}
          {author.url ? (
            <aside aria-label="About the author" className="mt-12 rounded-2xl border border-gray-200 bg-gray-50 p-6 md:p-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                {author.image ? <Image src={author.image.src} alt={author.image.alt} width={72} height={72} sizes="72px" loading="lazy" className="h-[72px] w-[72px] shrink-0 rounded-full object-cover ring-2 ring-secondary" /> : null}
                <div>
                  <p className={EYEBROW}>About the author</p>
                  <p className="mt-2 font-heading text-xl font-bold text-black">{author.label}</p>
                  {author.role ? <p className="text-sm text-gray-600">{author.role}</p> : null}
                  {author.bio ? <p className="mt-3 leading-relaxed text-gray-700">{author.bio}</p> : null}
                  <Link href={author.url} className={`${BTN_OUTLINE} mt-5`}>
                    More about {author.shortName}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </aside>
          ) : null}
        </div>
      </article>

      <section className="bg-secondary py-16 text-center px-4">
        <div className="container mx-auto max-w-4xl" data-reveal>
          <h2 className="text-3xl md:text-5xl font-black text-black mb-8 tracking-tight">{t.ctaHeading}</h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/contact/"
              data-track="book_appointment"
              className={`${btnBase} h-10 bg-black hover:bg-gray-900 text-white font-bold rounded-xl px-10 py-7 text-lg shadow-xl hover:-translate-y-1 transition-transform`}
            >
              {t.ctaButton}
            </Link>
            <a
              href={s.phoneHref}
              data-track="click_to_call"
              className={`${btnBase} transition-colors border h-10 border-black text-black hover:bg-black hover:text-white font-bold rounded-xl px-10 py-7 text-lg bg-transparent`}
            >
              {s.phone}
            </a>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
