import type { ReactNode } from "react";
import { preconnect } from "react-dom";
import { getSiteSettings } from "@/lib/content";
import { projectId } from "@/sanity/env";
import { businessSchema } from "@/lib/schema";
import { revealScript } from "@/lib/reveal-script";
import { lazyFramesScript } from "@/lib/lazy-frames-script";
import { JsonLd } from "@/components/ui/JsonLd";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/layout/ChatWidget";
import { Analytics } from "@/components/layout/Analytics";
import { ReviewBar } from "@/components/layout/ReviewBar";
import { HydrationSignal } from "@/components/layout/HydrationSignal";
import { OneDayNotice } from "@/components/layout/OneDayNotice";

/** Header, footer and site-wide behaviors. Used by the site layout and the 404 page. */
export async function SiteShell({ children }: { children: ReactNode }) {
  const s = await getSiteSettings();
  // Photos come from Sanity's image CDN: open the connection while the HTML is still parsing (the hero photo arrives sooner).
  if (projectId) preconnect("https://cdn.sanity.io");
  return (
    <>
      <JsonLd data={businessSchema(s)} />
      <a href="#main" className="sr-only z-[100] rounded-full bg-night-900 px-5 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <div className="min-h-screen flex flex-col font-sans">
        <Header
          menu={s.menu}
          cta={s.headerCta}
          phone={s.phone}
          phoneHref={s.phoneHref}
          logo={s.logo}
          siteName={s.name}
        />
        <main id="main" tabIndex={-1} className="grow outline-none">
          <OneDayNotice />
          {children}
        </main>
        <Footer settings={s} />
      </div>
      <ChatWidget />
      <HydrationSignal />
      <Analytics />
      <ReviewBar />
      <script dangerouslySetInnerHTML={{ __html: revealScript }} />
      <script dangerouslySetInnerHTML={{ __html: lazyFramesScript }} />
    </>
  );
}
