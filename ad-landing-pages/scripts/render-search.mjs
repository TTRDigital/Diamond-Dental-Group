// Renders the search-intent ad pages (/no-insurance, /implant-cost) from content/<slug>.json (layout "search").
// Same head, header, trust strip, dentist, office hours, footer, mobile bar and lead form as /offer and /implant
// (scripts/render.mjs), with sections built for the search: a big tap-to-call button, the PPO plan list, a membership
// card and cost factors. Tag Manager, the form field names and every phone number come from common content, not here.
import { ICONS } from "./icons.mjs";

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const attr = (s) => esc(s).replace(/"/g, "&quot;");
const svg = (name, cls = "icon") => (ICONS[name] || ICONS.check).replace("<svg ", `<svg class="${cls}" `);
const telDigits = (t) => String(t || "").replace(/[^\d+]/g, "");
const checks = (items, extra = "") =>
  `<ul class="checks${extra}">${(items || []).map((t) => `<li>${svg("check")}<span>${esc(t)}</span></li>`).join("")}</ul>`;
const heading = (h2, intro) => `<div class="heading"><h2>${esc(h2)}</h2><div class="rule"></div>${intro ? `\n      <p>${esc(intro)}</p>` : ""}</div>`;

// The price range block shows only when the content flag is on AND it has rows. Kept off until Kia or the office
// gives a real range (TTR-3772); the built-in content has no numbers in it.
export const showPriceRange = (c) => c.priceRange?.show === true && (c.priceRange.rows || []).length > 0;

// Only what this file adds; everything else is the shared site.css.
const STYLE = `.topbar{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.15rem 1.25rem;line-height:1.35}
.topbar a,.topbar-hours{display:inline-flex;align-items:center;gap:.35rem}.topbar svg{width:.85rem;height:.85rem;color:var(--gold);flex:none}
@media (max-width:640px){.topbar{flex-direction:column;font-size:.78rem;padding:.45rem .75rem}}
.hero-ctas{display:flex;flex-direction:column;align-items:center;gap:.75rem;width:100%}
.btn-call{font-size:1.3rem;padding:1.15rem 1rem;white-space:nowrap}.btn-call .icon{width:1.4rem;height:1.4rem}
.btn-ghost{background:transparent;color:inherit;border:2px solid currentColor;box-shadow:none}.btn-ghost:hover{background:rgba(255,255,255,.12);box-shadow:none}
.section:not(.dark) .btn-ghost:hover{background:var(--muted)}
.offer-card .for{font-size:.9rem;color:var(--muted-fg);text-align:center;margin:-.75rem 0 1.25rem}
.cards.five{grid-template-columns:1fr}@media (min-width:640px){.cards.five{grid-template-columns:repeat(2,1fr)}.cards.four{grid-template-columns:repeat(2,1fr)}.cards.three{grid-template-columns:repeat(3,1fr)}}
@media (min-width:1000px){.cards.five{display:flex;flex-wrap:wrap;justify-content:center}.cards.five .card{width:calc((100% - 6rem)/5)}.cards.four{grid-template-columns:repeat(4,1fr)}}
.cards.five .card{padding:1.4rem 1rem}.cards.five h3{font-size:1rem;margin:0}
@media (max-width:639px){.cards.five{gap:.75rem}.cards.five .card{display:flex;align-items:center;gap:1rem;text-align:left;padding:.9rem 1rem}.cards.five .ic{margin:0;width:2.75rem;height:2.75rem;flex:none}.cards.five .ic svg{width:1.3rem;height:1.3rem}}
.member{max-width:40rem;margin:0 auto}.member .price{font-family:var(--heading);font-weight:800;color:var(--gold-hover);font-size:2.6rem;line-height:1;margin:.25rem 0 1.25rem}
.member .price small{font-size:1rem;color:var(--muted-fg);font-weight:700}.member .lbl{font-weight:700;font-size:.85rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted-fg)}
.member .checks{margin-bottom:1.5rem}@media (min-width:640px){.member .checks{grid-template-columns:1fr 1fr}}.member .btn{width:100%}
.ppo-list{list-style:none;margin:0 auto;padding:0;max-width:56rem;display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
@media (min-width:768px){.ppo-list{grid-template-columns:repeat(3,1fr)}}
.ppo-list li{background:#fff;border:1px solid #eee;border-radius:.6rem;padding:.7rem .8rem;font-weight:600;font-size:.95rem;display:flex;gap:.5rem;align-items:center}
.ppo-list svg{width:1.1rem;height:1.1rem;color:var(--gold-hover);flex:none}
.ppo-note{text-align:center;margin-top:1.5rem;font-weight:600}.ppo-note a{text-decoration:underline;text-decoration-color:var(--gold)}
.price-table{max-width:40rem;margin:0 auto;list-style:none;padding:0}.price-table li{display:flex;justify-content:space-between;gap:1rem;padding:.8rem 0;border-bottom:1px solid var(--border);font-weight:600}
.call-band .hero-ctas{max-width:28rem;margin:0 auto}
.office-call{margin-top:1.25rem;width:100%}`;

export function renderSearchPage(c) {
  const { hero, office, footer, form, topbar, phone, doctor } = c;
  const tel = telDigits(phone.tel);
  const robots = c.seo?.noindex === false ? "index, follow" : "noindex, nofollow";
  const formBtn = (label, cls = "") => `<a class="btn${cls}" href="#claim" data-open-lead>${esc(label)}</a>`;
  const callBtn = (label, cls = "") => `<a class="btn${cls}" href="tel:${tel}">${svg("phone")}<span>${esc(label)}</span></a>`;
  // Call first or form first; both always there.
  const ctas = (o, ghostOnDark = true) => {
    const call = callBtn(o.callLabel || `Call ${phone.display}`, " btn-lg btn-call");
    const fm = formBtn(o.formLabel, " btn-lg");
    const ghost = (s) => s.replace('class="btn', 'class="btn btn-ghost');
    return `<div class="hero-ctas">${hero.primary === "form" ? fm + (ghostOnDark ? ghost(call) : call) : call + ghost(fm)}</div>`;
  };

  const trust = (c.trust || [])
    .map((t) => (t.icon === "stars" ? `<li><span class="stars" aria-hidden="true">★★★★★</span>${esc(t.text)}</li>` : `<li>${svg(t.icon, "")}${esc(t.text)}</li>`))
    .join("\n    ");
  const pill = [hero.eyebrow && `<div class="eyebrow">${esc(hero.eyebrow)}</div>`, `<div class="big">${esc(hero.big)}</div>`, hero.sub && `<div class="sub">${esc(hero.sub)}</div>`].filter(Boolean).join("");

  // Top bar hours line, grouped from office.hours ("Mon–Thu 10:00 am – 7:00 pm · Fri 8:30 am – 5:30 pm").
  const groups = [];
  for (const h of office.hours.filter((h) => h.open)) {
    const last = groups[groups.length - 1];
    if (last && last.text === h.text && (last.lastDay + 1) % 7 === h.day) { last.to = h.name; last.lastDay = h.day; }
    else groups.push({ from: h.name, to: h.name, text: h.text, lastDay: h.day });
  }
  const short = (n) => String(n).slice(0, 3);
  const hoursLine = groups.map((g) => `${short(g.from)}${g.to !== g.from ? `–${short(g.to)}` : ""} ${g.text}`).join(" · ");
  const hours = office.hours
    .map((h) => `<li data-day="${h.day}" data-open="${attr(h.open)}" data-close="${attr(h.close)}"${h.open ? "" : ' class="off"'}><span>${esc(h.name)}</span><span>${esc(h.text)}</span></li>`)
    .join("");

  const iconCards = (items, layout) =>
    `<div class="cards ${layout}">
      ${items.map((k) => `<div class="card"><div class="ic">${svg(k.icon, "")}</div><h3>${esc(k.title)}</h3>${k.text ? `<p>${esc(k.text)}</p>` : ""}</div>`).join("\n      ")}
    </div>`;
  const section = (cls, inner, id) => `<section class="section${cls ? ` ${cls}` : ""}"${id ? ` id="${id}"` : ""}>
  <div class="container">
    ${inner}
  </div>
</section>
`;

  const o = c.offer;
  const offerSec = o
    ? section("", `${heading(o.h2, o.intro)}
    <div class="offer-card">
      <div class="top"><span class="badge">${esc(o.badge)}</span><div class="was"${o.wasPlain ? ' style="text-decoration:none"' : ""}>${esc(o.was)}</div><div class="now">${esc(o.now)}</div><div class="save">${esc(o.save)}</div></div>
      <div class="body">
        ${o.for ? `<p class="for">${esc(o.for)}</p>` : ""}
        ${o.checks ? checks(o.checks) : ""}
        ${formBtn(o.cta)}
      </div>
    </div>`, "offer")
    : "";

  const pr = c.priceRange;
  const priceSec = showPriceRange(c)
    ? section("", `${heading(pr.h2, pr.intro)}
    <ul class="price-table">${pr.rows.map((r) => `<li><span>${esc(r.label)}</span><span>${esc(r.range)}</span></li>`).join("")}</ul>
    ${pr.note ? `<p class="ppo-note">${esc(pr.note)}</p>` : ""}`, "price")
    : "";

  const inc = c.included;
  const includedSec = inc ? section("muted", `${heading(inc.h2, inc.intro)}\n    ${iconCards(inc.items, "five")}`) : "";

  const cs = c.consult;
  const consultSec = cs ? section("muted", `${heading(cs.h2, cs.intro)}\n    ${iconCards(cs.items, "three")}\n    <div class="center mt">${formBtn(cs.cta, " btn-lg")}</div>`, "consult") : "";

  const fx = c.factors;
  const factorsSec = fx ? section("", `${heading(fx.h2, fx.intro)}\n    ${iconCards(fx.items, "four")}`, "cost") : "";

  const m = c.membership;
  const memberSec = m
    ? section("", `${heading(m.h2, m.intro)}
    <div class="plan member">
      <div class="lbl">${esc(m.priceLabel)}</div>
      <div class="price">${esc(m.price)}<small>${esc(m.per)}</small></div>
      <div class="label">${esc(m.label)}</div>
      ${checks(m.items, " tight")}
      ${callBtn(m.cta)}
    </div>`, "membership")
    : "";

  const p = c.ppo;
  const ppoSec = p
    ? section("muted", `${heading(p.h2, p.intro)}
    <ul class="ppo-list">${p.plans.map((n) => `<li>${svg("check", "")}<span>${esc(n)}</span></li>`).join("")}</ul>
    ${p.note ? `<p class="ppo-note"><a href="tel:${tel}">${esc(p.note)}</a></p>` : ""}`, "ppo")
    : "";

  const b = c.callBand;
  const band = b
    ? `<section class="urgency call-band">
  <h2>${esc(b.h2)}</h2>
  <p>${esc(b.text)}</p>
  ${ctas(b)}
</section>
`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.title)}</title>
<meta name="description" content="${attr(c.description)}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#000000">
<link rel="icon" href="/images/icon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="/images/icon-180.png">
<link rel="preload" as="image" href="${attr(hero.image)}" fetchpriority="high">
<link rel="stylesheet" href="/assets/site.css">
<style>${STYLE}</style>
<!-- Google Tag Manager: same container as the old ad pages (Google Ads AW-18248006682, form and phone-tap conversions) -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${c.gtm}');</script>
</head>
<body>
<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${c.gtm}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
<div class="topbar"><a href="${attr(topbar.mapsUrl)}" target="_blank" rel="noopener">${svg("pin")}<span>${esc(topbar.text)}</span></a><span class="topbar-hours">${svg("clock")}<span>${esc(hoursLine)}</span></span></div>
<header class="header">
  <div class="container">
    <span class="brand"><img src="/images/logo.png" alt="${esc(c.brand)} logo" width="270" height="200"><span>${esc(c.brand)}</span></span>
    <div class="header-right">
      <a class="header-phone" href="tel:${tel}">${svg("phone")}<span>${esc(phone.display)}</span></a>
      <a class="btn btn-sm" href="#claim" data-open-lead>${esc(c.headerCta)}</a>
    </div>
  </div>
</header>
<main>
<section class="hero">
  <img src="${attr(hero.image)}" alt="${attr(hero.imageAlt)}" width="1200" height="800" fetchpriority="high">
  <div class="hero-inner">
    <h1>${esc(hero.h1)}</h1>
    <div class="offer-pill">${pill}</div>
    ${ctas(hero)}
    <p class="note">${esc(hero.note)}</p>
  </div>
</section>
<section class="trust" aria-label="${attr(c.trustLabel)}">
  <div class="container"><ul>
    ${trust}
  </ul></div>
</section>
${priceSec}${offerSec}${includedSec}${consultSec}${factorsSec}${memberSec}${ppoSec}<section class="section dark">
  <div class="glow"></div>
  <div class="container doc">
    <div class="doc-photo"><img src="${attr(doctor.image)}" alt="${attr(doctor.name)}" width="720" height="719" loading="lazy"></div>
    <div>
      <span class="eyebrow-gold">${esc(doctor.eyebrow)}</span>
      <h2>${esc(doctor.name)}</h2>
      <p>${esc(doctor.bio)}</p>
      <blockquote>${esc(doctor.quote)}</blockquote>
      ${checks(doctor.checks, " tight")}
    </div>
  </div>
</section>
${band}<section class="section muted" id="hours">
  <div class="container">
    <div class="heading"><h2>${esc(office.heading)}</h2><div class="rule"></div></div>
    <div class="office">
      <div class="plan">
        <span class="status">Open</span>
        <div class="contact-line">${svg("phone")}<a href="tel:${tel}">${esc(phone.display)}</a></div>
        <div class="contact-line">${svg("pin")}<a href="${attr(topbar.mapsUrl)}" target="_blank" rel="noopener">${office.addressHtml.split(/<br\s*\/?>/i).map(esc).join("<br>")}</a></div>
        ${callBtn(`Call ${phone.display}`, " btn-lg office-call")}
      </div>
      <div class="plan">
        <h3>${esc(office.hoursHeading)}</h3>
        <ul class="hours">${hours}</ul>
      </div>
    </div>
  </div>
</section>
</main>
<footer class="footer">
  <span class="brand"><img src="/images/logo.png" alt="" width="270" height="200" loading="lazy"><span>${esc(c.brand)}</span></span>
  <p>${esc(footer.text)}</p>
  <small>${esc(footer.small)}</small>
</footer>
<div class="mobile-bar">
  <a class="call" href="tel:${tel}">${svg("phone")}Call</a>
  <button type="button" class="claim" data-open-lead>${esc(c.mobileCta)}</button>
</div>
<dialog class="lead" id="lead" aria-labelledby="lead-title">
  <div class="lead-inner">
    <button type="button" class="close" data-close aria-label="Close">×</button>
    <div class="lead-body">
      <h2 id="lead-title">${esc(form.title)}</h2>
      <p class="intro">${esc(form.intro)}</p>
      <form id="lead-form" action="/api/lead" method="post" novalidate>
        <div class="row2">
          <div class="field"><label for="f-first">${esc(form.firstName)}</label><input id="f-first" name="firstName" autocomplete="given-name" maxlength="60"></div>
          <div class="field"><label for="f-last">${esc(form.lastName)}</label><input id="f-last" name="lastName" autocomplete="family-name" maxlength="60"></div>
        </div>
        <div class="field"><label for="f-email">${esc(form.email)}</label><input id="f-email" name="email" type="email" autocomplete="email" required maxlength="160"></div>
        <div class="field"><label for="f-phone">${esc(form.phone)}</label><input id="f-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" placeholder="(555) 555-5555" required maxlength="40"></div>
        <div class="field"><label for="f-date">${esc(form.visitDate)}</label><input id="f-date" name="visitDate" type="date"></div>
        <div class="field"><label for="f-msg">${esc(form.message)}</label><textarea id="f-msg" name="message" placeholder="${attr(form.messagePlaceholder)}" maxlength="1000"></textarea></div>
        <div class="hp" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
        <input type="hidden" name="offer" value="${attr(form.offerValue)}">
        <label class="consent"><input type="checkbox" name="consent" value="yes" required><span>${esc(form.consent)}</span></label>
        <p class="form-error" role="alert"></p>
        <button type="submit" class="btn">${esc(form.submit)}</button>
      </form>
    </div>
    <div class="thanks" hidden>
      ${svg("check")}
      <h2>${esc(form.thanksTitle)}</h2>
      <p>${esc(form.thanksText)}</p>
      <a class="btn" href="tel:${tel}">Call ${esc(phone.display)}</a>
    </div>
  </div>
</dialog>
<script src="/assets/lead.js" defer></script>
${c.callTracking === true ? '<script src="/number.js" defer></script>\n' : ""}</body>
</html>
`;
}
