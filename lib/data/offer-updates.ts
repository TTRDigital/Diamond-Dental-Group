/*
 * Client's offer changes (Dec 2026 review of the redesign): the new patient special is $99 and includes individual
 * whitening trays and a personal-size mouthwash, and the whitening offer is $250 OFF in-office whitening.
 *
 * Sanity still holds the old text, so this swaps a field ONLY while it is exactly the old text. As soon as the field is
 * edited in /cms (to these values or anything else), the /cms value is shown and this does nothing. Once Sanity has the
 * new values, this file and its three calls in lib/content.ts can be deleted.
 */
import type { Offer } from "@/lib/types";

const OLD_ITEMS = ["Comprehensive dental exam", "Digital X-rays", "Cleaning", "Oral cancer screening", "Doctor consultation & personalized treatment plan"];
const NEW_ITEMS = ["Comprehensive dental exam", "Digital X-rays", "Cleaning", "Oral cancer screening", "Individual whitening trays", "Personal-size mouthwash", "Doctor consultation & personalized treatment plan"];

/** Whole-field swaps: old text (as in Sanity) → new text. */
const TEXT: Record<string, string> = {
  "$49 New Patient Special": "$99 New Patient Special",
  $49: "$99",
  "Save Over $276": "Save Over $226",
  "Claim My $49 Special": "Claim My $99 Special",
  "A complete dental checkup that typically costs over $325 — now just $49 for new patients without insurance. This is a limited-time new patient offer.":
    "A complete dental checkup that typically costs over $325 — now just $99 for new patients without insurance. This is a limited-time new patient offer.",
  // The same text as it read before "Grand Opening" was taken out (an older cached copy of Sanity can still have it).
  "A complete dental checkup that typically costs over $325 — now just $49 for new patients without insurance. This is a limited-time Grand Opening offer.":
    "A complete dental checkup that typically costs over $325 — now just $99 for new patients without insurance. This is a limited-time new patient offer.",
  "$49 new patient special, all PPO insurance accepted, and an in-house membership plan from $399/year. Affordable dental care in Roseville, CA.":
    "$99 new patient special, all PPO insurance accepted, and an in-house membership plan from $399/year. Affordable dental care in Roseville, CA.",
  "New to Diamond Dental Group? Your first visit is our $49 New Patient Special — a comprehensive exam, digital X-rays, cleaning, and oral cancer screening, all included (for new patients without insurance).":
    "New to Diamond Dental Group? Your first visit is our $99 New Patient Special — a comprehensive exam, digital X-rays, cleaning, oral cancer screening, individual whitening trays and a personal-size mouthwash, all included (for new patients without insurance).",
  "Is a cleaning included in the $49 special?": "Is a cleaning included in the $99 special?",
  "Yes — the $49 New Patient Special includes your exam, digital X-rays, cleaning, and oral cancer screening (new patients without insurance).":
    "Yes — the $99 New Patient Special includes your exam, digital X-rays, cleaning, oral cancer screening, individual whitening trays and a personal-size mouthwash (new patients without insurance).",
  "Every smile is unique. We'll give you a clear, complete cost breakdown at your consultation — with insurance and financing options explained. Ask about our $300 OFF new patient offer!":
    "Every smile is unique. We'll give you a clear, complete cost breakdown at your consultation — with insurance and financing options explained. Ask about our $250 OFF in-office whitening offer!",
  "Every smile is unique. We'll give you a clear, complete cost breakdown at your consultation — with insurance and financing options explained. Ask about our $49 New Patient Special!":
    "Every smile is unique. We'll give you a clear, complete cost breakdown at your consultation — with insurance and financing options explained. Ask about our $99 New Patient Special!",
};

const sameList = (a: unknown[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Applies the swaps anywhere in a page's content (strings and the offer's item list). */
export function withOfferUpdates<T>(v: T): T {
  if (typeof v === "string") return (TEXT[v] ?? v) as T;
  if (Array.isArray(v)) return (sameList(v, OLD_ITEMS) ? [...NEW_ITEMS] : v.map(withOfferUpdates)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withOfferUpdates(x)])) as T;
  return v;
}

/**
 * Offers show the discount and no treatment price: the implant offer's title in Sanity carries a price, which is left
 * out here, and the whitening offer is in-office whitening, $250 OFF. Applied only to an offer that still has the text
 * it has in Sanity now, so an offer edited in /cms (its price fields included) is shown as edited.
 */
export function withOfferTitles<O extends Offer | undefined>(o: O): O {
  if (!o) return o;
  if (o.amount === "$500 OFF" && o.title === "Dental Implants – $2,500") return { ...o, title: "Dental Implants" };
  if (o.amount === "$300 OFF" && o.title === "Teeth Whitening") return { ...o, amount: "$250 OFF", title: "In-Office Teeth Whitening" };
  return o;
}
