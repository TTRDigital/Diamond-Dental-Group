import { Icon, Stars } from "@/components/ui/Icon";
import { isPlaceholder } from "@/lib/placeholders";
import type { HomeContent } from "@/lib/data/pages";

/**
 * The home page's black trust strip (Home > Trust strip in /cms). Items still marked [PLACEHOLDER] (e.g. an unconfirmed
 * review count) are never shown. `noRatings` also leaves out the star item, for pages that make no review claims.
 */
export function TrustStrip({ items, noRatings = false, className = "py-6 md:py-8 relative z-20 -mt-2" }: { items: HomeContent["trust"]; noRatings?: boolean; className?: string }) {
  const trust = items.filter((t) => !isPlaceholder(t.text) && !(noRatings && t.icon === "stars"));
  if (!trust.length) return null;
  return (
    <section className={`bg-black text-white ${className}`}>
      <div className="container mx-auto px-4">
        <ul className={`grid grid-cols-2 ${trust.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"} gap-6 text-center divide-x divide-white/10`}>
          {trust.map((t) => (
            <li key={t.text} className="flex flex-col items-center px-2" data-reveal>
              {t.icon === "stars" ? (
                <span className="mb-2">
                  <Stars />
                </span>
              ) : (
                <Icon name={t.icon} className="w-8 h-8 text-secondary mb-2" />
              )}
              <span className="text-sm md:text-base font-semibold">{t.text}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
