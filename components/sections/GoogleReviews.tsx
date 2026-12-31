import { Star } from "lucide-react";
import { googleReviews } from "@/lib/data/google-reviews";

const monthYear = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * The practice's real Google reviews on a content page (TTR-6238; the design check asks for them whenever the client has
 * reviews). Cards swipe sideways inside their own row on phones and sit in a grid on desktop. Shown only, never marked up.
 */
export function GoogleReviews({ tone = "sand" }: { tone?: "sand" | "white" }) {
  if (!googleReviews.length) return null;
  return (
    <section aria-labelledby="google-reviews" data-ttr-reviews className={`section-tight border-t border-line ${tone === "sand" ? "bg-sand" : "bg-white"}`}>
      <div className="container-x">
        <h2 id="google-reviews" className="font-heading text-2xl font-bold text-ink-900 md:text-3xl">
          What Our Patients Say
        </h2>
        <p className="mt-2 text-grey-700">Real Google reviews from Diamond Dental Group patients in Roseville.</p>
        <ul className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {googleReviews.map((r) => (
            <li key={r.name} className="flex min-w-0 flex-col rounded-lg border border-line bg-ivory p-6 shadow-sm">
              <div className="mb-3 flex gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                {Array.from({ length: r.rating }, (_, i) => (
                  <Star key={i} className="h-4 w-4 fill-gold-500 text-gold-500" aria-hidden="true" />
                ))}
              </div>
              <blockquote className="flex-1 text-[15px] leading-[1.7] text-grey-700">{r.quote}</blockquote>
              <p className="mt-5 border-t border-line pt-4 text-sm font-semibold text-ink-900">
                {r.name}
                <span className="ml-2 font-normal text-grey-600">Google review · {monthYear(r.date)}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
