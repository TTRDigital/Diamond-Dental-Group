import { Fragment } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, CircleCheck, Phone, ShieldCheck, Star } from "lucide-react";
import { getHome, getServicesHub, getSiteSettings, getTestimonials, swapped } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";
import { PageSchema } from "@/components/ui/PageSchema";
import { isPlaceholder } from "@/lib/placeholders";
import { images } from "@/lib/data/images";
import { INSURER_LOGOS, OFFICE, heroPhoto } from "@/lib/data/photos";
import { Stars } from "@/components/ui/Icon";
import { CardRail, DoctorSplit, InsurancePromo, OfferPrice, PageHero, PhotoBanner, PhotoSteps, PhotoTrio, SectionHead, ServiceCards, VisitSection } from "@/components/sections/Blocks";

export async function generateMetadata(): Promise<Metadata> {
  const h = await getHome();
  return pageMetadata(h.seo, "/", h.hero.image);
}

/*
 * Home, section for section in the Valencia Dentistry order: photo hero, three photos edge to edge, a full-width
 * photo banner, photo cards (here: three treatments), the dentist beside a half-screen photo, a row of cards running off the edge (here: offers, membership and insurance; reviews join once approved),
 * steps written over photos, and the visit block with the map. All words are the site's own.
 */
export default async function HomePage() {
  const [h, s, reviews, hub] = await Promise.all([swapped("/", getHome()), getSiteSettings(), getTestimonials(), swapped("/", getServicesHub())]);
  const services = s.menu.find((m) => m.groups?.length)?.groups ?? [];
  // Items still marked [PLACEHOLDER] (e.g. an unconfirmed review count) are not shown.
  const trust = h.trust.filter((t) => !isPlaceholder(t.text));
  const rating = isPlaceholder(h.reviews.rating) ? "" : h.reviews.rating;
  // All photos are the practice's own (lib/data/photos.ts).
  const trioPhotos = [{ image: images.drNikpour, imageClass: "object-[50%_20%]" }, { image: OFFICE.hallway2 }, { image: OFFICE.operatory2, imageClass: "object-[50%_35%]" }];
  const stepPhotos = [OFFICE.frontDeskFlowers, OFFICE.scanReview, OFFICE.treatmentRoom2, OFFICE.waitingRoom2];

  const offerCards = h.offers.others.map((o) => {
    // The treatment's own line from the featured services (same words as above).
    // ("In-Office Teeth Whitening" takes the Teeth Whitening line.)
    const line = h.featured.items.find((f) => o.title.toLowerCase().endsWith(f.title.toLowerCase()))?.text;
    return (
      <Fragment key={o.title}>
        <span className="text-xs font-bold uppercase tracking-[0.12em] text-gold-700">{hub.template.offerLabel}</span>
        <span className="mt-3 text-[1.75rem] font-semibold leading-none text-ink-900">{o.amount}</span>
        <span className="mt-2 font-semibold text-ink-900">{o.title}</span>
        <OfferPrice o={o} className="mt-1" />
        {line ? <span className="mt-2 text-grey-700">{line}</span> : null}
        <span className="mt-auto pt-6">
          <Link href="/contact/" data-track="book_appointment" aria-label={`${h.offers.otherButton} ${o.amount} ${o.title}${o.price ? ` ${o.price}` : ""}`} className="link-arrow">
            {h.offers.otherButton}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </span>
      </Fragment>
    );
  });
  // The new patient special leads the row ("$99 New Patient Special" → "$99" over "New Patient Special").
  const main = h.offers.main.title.match(/^(\$[\d,]+)\s+(.+)$/);
  const specialCard = (
    <Fragment key="special">
      <span className="text-xs font-bold uppercase tracking-[0.12em] text-gold-700">{h.offers.badge}</span>
      <span className="mt-3 text-[1.75rem] font-semibold leading-none text-ink-900">{main ? main[1] : h.offers.main.title}</span>
      {main ? <span className="mt-2 font-semibold text-ink-900">{main[2]}</span> : null}
      {h.offers.main.text ? <span className="mt-2 text-grey-700">{h.offers.main.text}</span> : null}
      <span className="mt-auto pt-6">
        <Link href="/contact/" data-track="book_appointment" aria-label={`${h.offers.main.button}: ${h.offers.main.title}`} className="link-arrow">
          {h.offers.main.button}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </span>
    </Fragment>
  );
  const membershipCard = (
    <>
      <Star className="h-6 w-6 text-gold-700" aria-hidden="true" />
      <span className="mt-3 text-[1.125rem] font-semibold text-ink-900">{h.membership.heading}</span>
      <span className="mt-2 text-grey-700">
        {h.membership.text} <strong className="font-semibold text-ink-900">{h.membership.price}</strong> {h.membership.textAfter}
      </span>
      <span className="mt-auto pt-6">
        <Link href="/patient-care/" className="link-arrow">
          {h.membership.link}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </span>
    </>
  );
  const insuranceCard = (
    <>
      <ShieldCheck className="h-6 w-6 text-gold-700" aria-hidden="true" />
      <span className="mt-3 text-[1.125rem] font-semibold text-ink-900">{h.insurance.heading}</span>
      <span className="mt-2 text-grey-700">{h.insurance.text}</span>
      <span className="mt-auto pt-6">
        <Link href="/patient-care/" className="link-arrow">
          {h.insurance.link}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </span>
    </>
  );
  const reviewCards = reviews.slice(0, 6).map((r) => (
    <Fragment key={r.name}>
      <Stars className="h-4 w-4" />
      <blockquote className="mt-4 text-grey-700">&ldquo;{r.quote}&rdquo;</blockquote>
      <span className="mt-auto pt-6 font-semibold text-ink-900">{r.name}</span>
    </Fragment>
  ));

  return (
    <>
      <PageSchema seo={h.seo} path="/" />

      {/* 1. Hero: the storefront photo edge to edge, the words low on the left (phones: photo first, words below). */}
      <PageHero
        home
        pill={h.hero.note}
        heading={h.hero.heading}
        lead={h.hero.text}
        image={heroPhoto(h.hero.image)}
        imageClass="object-center lg:object-top"
        primary={{
          label: h.hero.button,
          href: "/contact/",
          track: "book_appointment",
        }}
        secondary={{
          label: s.phone,
          href: s.phoneHref,
          track: "click_to_call",
        }}
      />

      {/* 2. Three photos edge to edge, title and line under each. */}
      <PhotoTrio
        heading={h.why.heading}
        text={trust.map((t) => t.text).join(" · ") || h.hero.text}
        items={h.why.items.map((it, i) => ({
          title: it.title,
          text: it.text,
          ...trioPhotos[i % trioPhotos.length],
        }))}
      />

      {/* 3. Full-width photo banner: the new patient special. */}
      <PhotoBanner
        eyebrow={h.offers.badge}
        heading={h.offers.main.title}
        text={h.offers.main.text}
        image={OFFICE.treatmentRoom4}
        link={{
          label: h.offers.main.button,
          href: "/contact/",
          track: "book_appointment",
        }}
      >
        <ul className="mt-5 grid gap-2 text-white/90 sm:grid-cols-2">
          {h.offers.main.items.map((it) => (
            <li key={it} className="flex items-start gap-2">
              <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
              {it}
            </li>
          ))}
        </ul>
      </PhotoBanner>

      {/* 4. Three treatments as icon cards, with the link to all of them (Valencia's row of three cards). */}
      <section className="section bg-cream" id="services">
        <div className="container-x">
          <SectionHead heading={h.featured.heading} center />
          <div className="mt-12">
            <ServiceCards
              linkLabel={hub.cardLink}
              items={h.featured.items.slice(0, 3).map((it) => ({
                label: services.find((g) => g.links.some((l) => l.href === it.href))?.heading,
                title: it.title,
                text: it.text,
                href: it.href,
              }))}
            />
          </div>
          <p className="mt-8 text-center">
            <Link href={h.featured.buttonHref} className="link-arrow">
              {h.featured.button}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </p>
        </div>
      </section>

      {/* 6. Meet your dentist: words left, the photo filling the right half. */}
      <DoctorSplit
        id="meet-your-dentist"
        eyebrow={h.dentist.eyebrow}
        heading={h.dentist.heading}
        paragraphs={[h.dentist.text]}
        image={h.dentist.image}
        primary={{
          label: h.cta.button,
          href: "/contact/",
          track: "book_appointment",
        }}
        secondary={{ label: h.dentist.link, href: "/about/" }}
      />

      {/* 7. Card row running off the edge: approved reviews (once in /cms), the offers, membership and insurance. */}
      <CardRail
        heading={reviews.length ? h.reviews.heading : h.offers.heading}
        text={reviews.length ? undefined : h.offers.text}
        box={
          <div className="flex items-center gap-4 rounded-lg bg-white px-5 py-4">
            {rating ? (
              <>
                <span className="text-xl font-semibold text-ink-900">{rating}</span>
                <Stars className="h-4 w-4" />
              </>
            ) : (
              <>
                <Phone className="h-6 w-6 text-gold-700" aria-hidden="true" />
                <span className="text-sm leading-tight">
                  <span className="block text-grey-600">{h.offers.footer}</span>
                  <a href={s.phoneHref} data-track="click_to_call" className="text-[1.125rem] font-semibold text-ink-900 hover:underline">
                    {s.phone}
                  </a>
                </span>
              </>
            )}
          </div>
        }
        cards={[...reviewCards, specialCard, ...offerCards, membershipCard, insuranceCard]}
      />

      {/* Insurance plan banner (DeltaCare USA). */}
      <InsurancePromo s={s} logo={INSURER_LOGOS[s.insurancePromo.logo]} />

      {/* 8. Steps written over photos. */}
      <PhotoSteps
        eyebrow={h.journey.eyebrow}
        heading={h.journey.heading}
        button={{
          label: h.hero.button,
          href: "/contact/",
          track: "book_appointment",
        }}
        items={h.journey.items.slice(0, 3).map((it, i) => ({
          title: it.title,
          text: it.text,
          image: stepPhotos[i],
          link:
            i === 0
              ? {
                  label: s.mobileBookLabel,
                  href: "/contact/",
                  track: "book_appointment",
                }
              : undefined,
        }))}
      />

      {/* 9. Visit block with the map. */}
      <VisitSection s={s} heading={h.cta.heading} text={h.cta.text} bookLabel={h.cta.button} />
    </>
  );
}
