import { createHmac } from "node:crypto";
// Lead form of the Diamond Dental Google Ads pages (/offer and /implant). Sends each request to the GoHighLevel inbound
// webhook (GHL_DIAMOND_WEBHOOK_URL in Vercel, set by a person, never in the page) and to TTR OS (the client's Leads page),
// so a lead is never lost to one side being down. The visitor gets a thank-you when either side took it. Each call gives
// up after 5 seconds. The free-text message goes to TTR OS only (never to GHL). The TTR OS site key is public (it is in the main site's page source too); TTR_SITE_KEY overrides it.
const SITE_KEY = process.env.TTR_SITE_KEY || "jFPFfmHN6H1wH9hZT0Pbkg";
const OS_URL = process.env.TTR_OS_URL || "https://ttr-portal.vercel.app";
const FALLBACK_ORIGIN = "https://diamond-ad-pages.vercel.app";
const PAGES = { "/offer": "Google Ads - $49 bundle page", "/implant": "Google Ads - implant page", "/no-insurance": "Google Ads - no insurance page", "/implant-cost": "Google Ads - implant cost page" };
const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001F\u007F]/g, " ").trim().slice(0, n);

// The TTR OS form guard first (TTR-5054): with TTR_FORM_SECRET set in Vercel (the client's form secret, server only), the copy for TTR OS is
// signed (x-ttr-signature: HMAC-SHA256 hex of the body; the TTR-4129 contract) and sent BEFORE GoHighLevel. Only what TTR OS keeps as a lead goes
// on to GoHighLevel; a pitch or scam it files under "Not a customer", and a bot it refuses, stop there (the visitor sees the normal thank-you).
// When TTR OS can't say (down, slow, a wrong secret, a rate limit), GoHighLevel gets it as before, so no patient is lost. A test ("[TEST]" in the
// message from an agency address) goes to TTR OS only. Without the secret, nothing changes: both get it at once, unsigned, as before.
export const BOT_REFUSALS = new Set(["honeypot", "too_fast", "botid"]);
const word = (v) => (typeof v === "string" && /^[a-z0-9_]{1,40}$/i.test(v) ? v : "");
/** The signed form of the copy: the guard's fields added (no BotID here: "unknown"; the visitor's address; the time it was signed), then the signature. */
export function signedCopy(params, secret, ip, now = Date.now()) {
  const body = new URLSearchParams(params);
  body.set("ttr_bot", "unknown"); body.set("ttr_ip", String(ip || "").slice(0, 64)); body.set("ttr_ts", String(now));
  const text = body.toString();
  return { body: text, signature: createHmac("sha256", secret).update(text, "utf8").digest("hex") };
}
/** TTR OS's answer to a signed copy: lead, not_customer, refused (with its reason) or unknown. Never throws. */
export async function askTtrOs(url, copy, headers, fetchFn = fetch) {
  try {
    const r = await fetchFn(`${url}/api/site/form`, { method: "POST", signal: AbortSignal.timeout(5000), body: copy.body, headers: { ...headers, "x-ttr-signature": copy.signature } });
    const a = (await r.json().catch(() => null)) || {};
    if (r.status === 200 && a.ok === true) return { result: word(a.outcome) === "not_customer" ? "not_customer" : "lead", reason: "" };
    if (r.status === 200 && word(a.outcome) === "refused") return { result: "refused", reason: word(a.reason) };
    return { result: "unknown", reason: `${r.status} ${word(a.outcome)} ${word(a.reason)}`.trim() };
  } catch (e) { return { result: "unknown", reason: word(e?.name) || "error" }; }
}
/** May it go on to GoHighLevel? Only a lead; a pitch and a bot stop; when TTR OS can't say, yes. */
export const goesOn = (a) => !a || (a.result !== "not_customer" && !(a.result === "refused" && BOT_REFUSALS.has(a.reason)));

export async function POST(req) {
  let form;
  try { form = await req.formData(); } catch { return Response.json({ ok: false, error: "Bad request." }, { status: 400 }); }
  if (clean(form.get("website"), 50)) return Response.json({ ok: true }); // honeypot: a person never fills this
  const firstName = clean(form.get("firstName"), 60), lastName = clean(form.get("lastName"), 60);
  const email = clean(form.get("email"), 160), phone = clean(form.get("phone"), 40);
  const visitDate = clean(form.get("visitDate"), 20), message = clean(form.get("message"), 1000);
  const offer = clean(form.get("offer"), 80), consent = clean(form.get("consent"), 5) === "yes";
  const path = clean(form.get("page"), 40).replace(/\/$/, "") || "/offer";
  const source = PAGES[path] || "Google Ads - landing page";
  const digits = phone.replace(/\D/g, "");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || digits.length < 10 || (visitDate !== "" && !/^\d{4}-\d{2}-\d{2}$/.test(visitDate)) || !consent)
    return Response.json({ ok: false, error: "Please check your email, phone, visit date and the consent box." }, { status: 400 });

  // The page's own address (preview or, later, a real domain); only https hosts we expect are passed on.
  const origin = (() => {
    const o = req.headers.get("origin") || "";
    return /^https:\/\/([a-z0-9-]+\.)*(vercel\.app|diamonddentalgroups\.com)$/i.test(o) ? o : FALLBACK_ORIGIN;
  })();
  const landing = clean(form.get("landing"), 500);
  const pageUrl = landing.startsWith(origin) ? landing : `${origin}${path}`;
  const ua = req.headers.get("user-agent") || "", ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const name = `${firstName} ${lastName}`.trim();
  const tasks = [];
  const secret = String(process.env.TTR_FORM_SECRET || "").trim().replace(/^["']|["']$/g, "");
  const test = /^\s*\[TEST\]/i.test(message) && (String(process.env.LEAD_TEST_DOMAINS || "").trim() || "ttrdigitalmarketing.com").toLowerCase().split(/[,\s]+/).includes(email.toLowerCase().split("@")[1] || "");

  const hook = process.env.GHL_DIAMOND_WEBHOOK_URL;
  const toGhl = () => fetch(hook, {
      method: "POST", headers: { "content-type": "application/json" }, signal: AbortSignal.timeout(5000),
      body: JSON.stringify({ firstName, lastName, fullName: name, email, phone, visitDate, offer, source, consent: "yes", page: pageUrl }),
    }).then((r) => r.ok).catch(() => false);
  const hasGhl = !!(hook && /^https:\/\//.test(hook));

  const note = [offer && `Offer: ${offer}.`, visitDate && `Visit date requested: ${visitDate}.`, "Consent box checked: agreed to receive communications from the practice.", message && `Message: ${message}`, source].filter(Boolean).join(" ");
  const os = new URLSearchParams({ k: SITE_KEY, p: `${path}/`, r: clean(form.get("referrer"), 500) || req.headers.get("referer") || "", u: pageUrl, f_name: name || email, f_phone: phone, f_email: email, f_message: note });
  const osHeaders = { "content-type": "application/x-www-form-urlencoded", "user-agent": ua || "Mozilla/5.0 (Diamond Dental ad page form)", "x-forwarded-for": ip, origin };
  if (secret) {
    // TTR OS first, signed (TTR-5054).
    if (test) os.set("f_test", "1");
    const answer = await askTtrOs(OS_URL, signedCopy(os, secret, ip), osHeaders);
    if (answer.result === "unknown") console.error(`[lead] TTR OS did not say what it did (${answer.reason}): sending on to GoHighLevel.`);
    if (test) return Response.json({ ok: answer.result === "lead" || answer.result === "not_customer", test: true });
    if (!goesOn(answer)) { console.log(`[lead] TTR OS ${answer.result === "not_customer" ? "filed it under Not a customer" : `refused it (${answer.reason})`}: not sent to GoHighLevel.`); return Response.json({ ok: true }); }
    const ghl = hasGhl ? await toGhl() : false;
    if (!ghl && answer.result !== "lead") return Response.json({ ok: false, error: "We could not send that. Please call (916) 282-5377." }, { status: 502 });
    return Response.json({ ok: true });
  }
  // No secret yet: as before, GoHighLevel and the unsigned copy at once.
  if (hasGhl) tasks.push(toGhl());
  tasks.push(fetch(`${OS_URL}/api/site/form`, {
    method: "POST", signal: AbortSignal.timeout(5000), body: os, headers: osHeaders,
  }).then((r) => r.status < 500).catch(() => false));

  const done = await Promise.all(tasks);
  if (!done.some(Boolean)) return Response.json({ ok: false, error: "We could not send that. Please call (916) 282-5377." }, { status: 502 });
  return Response.json({ ok: true });
}
