import "../globals.css";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import { Fragment } from "react";
import { ArrowRight, CircleCheck, CircleQuestionMark, Phone } from "lucide-react";
import { getAbout, getCityPage, getCityPages, getHome, getServices, getServicesHub, getSiteSettings, type PtBlock } from "@/lib/content";
import { draftsOn } from "@/lib/sanity/fetch";
import { postAuthor } from "@/lib/author";
import { pageMetadata } from "@/lib/seo";
import { seoSchemaNodes } from "@/lib/schema";
import { absoluteUrl, siteUrl } from "@/lib/site";
import { headingId, photoFrame } from "@/lib/post-design";
import { images } from "@/lib/data/images";
import type { Img } from "@/lib/types";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { SiteShell } from "@/components/layout/SiteShell";
import { JsonLd } from "@/components/ui/JsonLd";
import { PageSchema } from "@/components/ui/PageSchema";
import { btnBase, btnGold } from "@/components/ui/Buttons";
import { Icon } from "@/components/ui/Icon";
import { TrustStrip } from "@/components/sections/TrustStrip";
import { BODY_LINK, Band, H2, P } from "@/components/blog/ArticleBody";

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
 * Layout (TTR-3312): laid out like the site's service pages and blog posts, never adding words of its own. Everything
 * around the page's text is the site's existing copy and photos: the dark hero (the page's photo, else the office
 * storefront), the home page's trust strip (without the review stars), the first paragraph in the "In short" box, each
 * H2 as its own section, short bullet lists as check cards, a FAQ section as question cards, the treatment-room photo
 * between sections when the page has no photo of its own, the mid-page Book band (the home page's closing heading),
 * the related service cards (the services the text links to, then the home page's featured services), the author box
 * from the About page and the gold closing band. No FAQ or rating schema is added.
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

const isBullet = (b: PtBlock) => b._type === "block" && b.listItem === "bullet" && (b.level ?? 1) === 1;

/** Runs of blocks: a short bullet list (2 to 8 items of at most 170 characters, as on the blog) becomes check cards. */
function runs(blocks: PtBlock[]): ({ cards: PtBlock[] } | { blocks: PtBlock[] })[] {
  const out: ({ cards: PtBlock[] } | { blocks: PtBlock[] })[] = [];
  for (let i = 0; i < blocks.length; ) {
    if (isBullet(blocks[i])) {
      let j = i;
      while (j < blocks.length && blocks[j]._type === "block" && blocks[j].listItem) j++;
      const list = blocks.slice(i, j);
      const cards = list.every(isBullet) && list.length >= 2 && list.length <= 8 && list.every((b) => blockText(b).length <= 170);
      out.push(cards ? { cards: list } : { blocks: list });
      i = j;
    } else {
      const last = out[out.length - 1];
      if (last && "blocks" in last) last.blocks.push(blocks[i]);
      else out.push({ blocks: [blocks[i]] });
      i++;
    }
  }
  return out;
}

/** A FAQ section's questions: each H3 with the blocks under it, or a paragraph that starts with a bold question. */
function faqItems(blocks: PtBlock[]): { intro: PtBlock[]; items: { q: PtBlock; a: PtBlock[] }[] } | null {
  const intro: PtBlock[] = [];
  const items: { q: PtBlock; a: PtBlock[] }[] = [];
  for (const b of blocks) {
    if (b._type === "block" && b.style === "h3" && blockText(b)) items.push({ q: { ...b, style: "normal" }, a: [] });
    else if (items.length) items[items.length - 1].a.push(b);
    else intro.push(b);
  }
  return items.length >= 2 ? { intro, items } : null;
}

/** The block as a plain run of text (for a card or a question): no <p> of its own, marks and links kept. */
const inlineComponents = (wrap: (children: React.ReactNode) => React.ReactNode): PortableTextComponents => ({
  ...components,
  block: { normal: ({ children }) => <>{wrap(children)}</> },
  listItem: { bullet: ({ children }) => <>{wrap(children)}</> },
  list: { bullet: ({ children }) => <>{children}</> },
});
const plain = inlineComponents((c) => c);

function Blocks({ blocks }: { blocks: PtBlock[] }) {
  return (
    <>
      {runs(blocks).map((r, i) =>
        "cards" in r ? (
          <ul key={i} className="my-8 grid gap-3 sm:grid-cols-2">
            {r.cards.map((b, j) => (
              <li
                key={b._key ?? j}
                data-reveal
                className="flex items-start gap-3 rounded-xl border border-gray-100 bg-gray-50 p-4 text-[16px] leading-relaxed text-gray-800 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md"
              >
                <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-secondary" aria-hidden="true" />
                <span>
                  <PortableText value={[{ ...b, listItem: undefined, level: undefined, style: "normal" }] as never} components={plain} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <PortableText key={i} value={r.blocks as never} components={components} />
        ),
      )}
    </>
  );
}

function SectionBlock({ s }: { s: Section }) {
  const faq = FAQ_HEADING.test(blockText(s.heading)) ? faqItems(s.blocks) : null;
  return (
    <section aria-labelledby={s.id}>
      <h2 id={s.id} className={H2}>
        {blockText(s.heading)}
      </h2>
      {faq ? (
        <>
          <Blocks blocks={faq.intro} />
          <div className="space-y-4">
            {faq.items.map((f, i) => (
              <div key={f.q._key ?? i} className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-md" data-reveal>
                <h3 className="flex gap-3 font-heading text-lg font-bold leading-snug text-black">
                  <CircleQuestionMark className="mt-0.5 h-6 w-6 shrink-0 text-secondary" aria-hidden="true" />
                  <span>
                    <PortableText value={[f.q] as never} components={plain} />
                  </span>
                </h3>
                <div className="mt-3 pl-9 [&>p:last-child]:mb-0">
                  <Blocks blocks={f.a} />
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <Blocks blocks={s.blocks} />
      )}
    </section>
  );
}

/** A photo between sections: full width on phones, rounded from small tablets up (as on the blog). */
function Figure({ image }: { image: Img }) {
  const frame = photoFrame(image);
  return (
    <figure className="-mx-4 my-10 sm:mx-0" data-reveal>
      <div className={`relative overflow-hidden bg-gray-100 shadow-sm sm:rounded-2xl ${frame.aspect}`}>
        <Image src={image.src} alt={image.alt} fill loading="lazy" sizes="(min-width: 752px) 720px, 100vw" className={`object-cover ${frame.position}`} />
      </div>
    </figure>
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

  // The hero always has a photo: the page's own, else the office storefront (the home page's hero photo).
  const heroImage = p.image ?? home.hero.image;
  const hero = photoFrame(heroImage);
  const { lead, sections } = sectionsOf(body);
  const answer = lead[0]?._type === "block" && !lead[0].style?.match(/^h\d/) && !lead[0].listItem && blockText(lead[0]) ? lead[0] : undefined;
  const leadRest = answer ? lead.slice(1) : lead;
  // A page with no photo in its text gets the treatment-room photo before its second section.
  const ownPhotos = body.some((b) => b._type === "image" && b.img);
  const photoBefore = !ownPhotos && sections.length >= 2 && heroImage.src !== images.treatmentRoom.src ? sections[1].id : undefined;
  // The Book band halfway down (pages with at least three sections).
  const bandBefore = sections.length >= 3 ? sections[Math.max(2, Math.ceil(sections.length / 2))]?.id ?? sections[sections.length - 1].id : undefined;
  const button = { label: t.primaryButton, href: "/contact/" };

  // Related services: the service pages the text links to, then the home page's featured services, three in all.
  const linked = linkedServicePaths(p.body)
    .map((href) => services.find((sv) => `/services/${sv.slug}/` === href))
    .filter((sv): sv is NonNullable<typeof sv> => !!sv)
    .map((sv) => ({ href: `/services/${sv.slug}/`, title: sv.name, text: sv.sub, icon: home.featured.items.find((f) => f.href === `/services/${sv.slug}/`)?.icon ?? ("circleCheck" as const) }));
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
        {/* The site's dark band: heading and byline, with the page's photo on the right when it has one. */}
        <header className="relative overflow-hidden bg-black text-white">
          <div className="absolute inset-0 bg-gradient-to-br from-[#0a0a0a] via-[#161616] to-[#2a2000] opacity-90" />
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(229,184,51,0.16),transparent_55%)]" />
          <div className="relative z-10 mx-auto max-w-6xl lg:px-4">
            <div className="grid items-center lg:grid-cols-[minmax(0,1fr)_minmax(0,46%)] lg:gap-12 lg:py-16">
              <figure className={`relative ${hero.aspect} lg:order-2 lg:overflow-hidden lg:rounded-3xl lg:shadow-2xl lg:ring-1 lg:ring-white/10`}>
                <Image src={heroImage.src} alt={heroImage.alt} fill priority fetchPriority="high" sizes="(min-width: 1024px) 520px, 100vw" className={`object-cover ${hero.position}`} />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black to-transparent lg:hidden" aria-hidden="true" />
              </figure>
              <div className="px-4 pb-12 pt-5 lg:order-1 lg:px-0 lg:py-0">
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
          </div>
        </header>

        <TrustStrip items={home.trust} noRatings className="py-6 md:py-8" />

        <div className="mx-auto max-w-[720px] px-4 py-10 md:py-14">
          {/* In short: the page's first paragraph, the direct answer (as on the blog). */}
          {answer ? (
            <div className="rounded-2xl border-l-4 border-secondary bg-secondary/10 px-6 py-6 md:px-8 md:py-7 [&>p]:mb-0 [&>p]:text-lg [&>p]:leading-[1.65] [&>p]:text-black md:[&>p]:text-[1.3rem] md:[&>p]:leading-[1.6]">
              <span className={`${EYEBROW} mb-2 block`}>In short</span>
              <PortableText value={[answer] as never} components={components} />
            </div>
          ) : null}
          <div className={answer ? "mt-8" : ""}>
            <Blocks blocks={leadRest} />
          </div>
          {sections.map((sec) => (
            <Fragment key={sec.id}>
              {bandBefore === sec.id ? <Band text={home.cta.heading} phone={s.phone} phoneHref={s.phoneHref} button={button} stacked /> : null}
              {photoBefore === sec.id ? <Figure image={images.treatmentRoom} /> : null}
              <SectionBlock s={sec} />
            </Fragment>
          ))}

          {/* About the author, in the About page's own words (as on the blog). */}
          {author.url ? (
            <aside aria-label="About the author" className="mt-14 rounded-2xl border border-gray-200 bg-gray-50 p-6 md:p-8" data-reveal>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                {author.image ? <Image src={author.image.src} alt={author.image.alt} width={112} height={112} sizes="112px" loading="lazy" className="h-28 w-28 shrink-0 rounded-2xl object-cover shadow-md ring-4 ring-white" /> : null}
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

      {/* Related services: the home page's service cards. */}
      {related.length ? (
        <section aria-labelledby="related-services" className="bg-animated-mesh border-t border-gray-100 px-4 py-14 md:py-20" data-anim>
          <div className="relative z-10 mx-auto max-w-6xl">
            <div className="mb-10 text-center" data-reveal>
              <h2 id="related-services" className="mb-4 text-3xl font-bold text-black md:text-4xl">
                Related services
              </h2>
              <div className="mx-auto h-1 w-20 rounded-full bg-secondary" />
            </div>
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {related.map((it) => (
                <li key={it.href} data-reveal>
                  <Link
                    href={it.href}
                    className="group flex h-full flex-col items-start rounded-xl border border-gray-100 bg-white/90 p-8 shadow-md backdrop-blur-sm transition-all hover:-translate-y-2 hover:shadow-xl"
                  >
                    <span className="mb-6 flex h-12 w-12 items-center justify-center rounded-full border-2 border-secondary transition-colors group-hover:bg-secondary">
                      <Icon name={it.icon} className="h-6 w-6 text-secondary group-hover:text-black" />
                    </span>
                    <span className="mb-3 text-xl font-bold text-black">{it.title}</span>
                    <span className="mb-4 grow text-gray-600">{it.text}</span>
                    <span className="mt-auto flex items-center font-bold text-black underline decoration-secondary decoration-2 underline-offset-4">
                      {hub.cardLink}
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-10 text-center" data-reveal>
              <Link
                href={home.featured.buttonHref}
                className={`${btnBase} rounded-md border border-secondary bg-white/50 px-8 py-6 text-lg font-bold text-black backdrop-blur-sm transition-colors hover:bg-secondary`}
              >
                {home.featured.button}
              </Link>
            </div>
          </div>
        </section>
      ) : null}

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
