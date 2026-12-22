import type { ReactNode } from "react";

/*
 * Line icons for the treatments (48 x 48 grid, 2 px stroke, current colour), drawn for this site: one tooth shape
 * and a detail per treatment. Used on the service cards instead of photos.
 */

const TOOTH =
  "M15 8c-4 0-7 3.2-7 8 0 4 1.6 6.8 2.8 10.4 1.2 3.8 1.4 8.6 2.6 12.6.6 2 3.2 2.4 4 .4 1.2-3.2 1.6-7.4 3.2-9.6.8-1.2 2.4-1.2 3.2 0 1.6 2.2 2 6.4 3.2 9.6.8 2 3.4 1.6 4-.4 1.2-4 1.4-8.8 2.6-12.6C38.4 22.8 40 20 40 16c0-4.8-3-8-7-8-3.2 0-5.2 1.8-9 1.8S18.2 8 15 8Z";

const tooth = <path d={TOOTH} />;

const ICONS: Record<string, ReactNode> = {
  // a thin shell over the front of the tooth
  "porcelain-veneers": (
    <>
      {tooth}
      <path d="M12.5 14c3.4 1.7 7.3 2.6 11.5 2.6s8.1-.9 11.5-2.6" />
      <path d="M16 20.5c2.6.9 5.3 1.3 8 1.3s5.4-.4 8-1.3" />
    </>
  ),
  // a tooth with sparkles
  "teeth-whitening": (
    <>
      {tooth}
      <path d="M43 2.5v7M39.5 6h7" />
      <path d="M6 38v5M3.5 40.5h5" />
      <path d="M17 14.5c1.9-1.1 4.2-1.7 6.6-1.7" />
    </>
  ),
  // a clear aligner tray
  invisalign: (
    <>
      <path d="M8 36V21c0-8.3 7.2-15 16-15s16 6.7 16 15v15" />
      <path d="M14 36V22c0-5.5 4.5-10 10-10s10 4.5 10 10v14" />
      <path d="M8 36h6M34 36h6" />
      <path d="M12.5 15.5c1.4-2.6 3.6-4.6 6.2-5.7" />
    </>
  ),
  // a crown on an implant post
  "dental-implants": (
    <>
      <path d="M14 5h20c2.2 0 3.6 2 3 4.2L35 17H13l-2-7.8C10.4 7 11.8 5 14 5Z" />
      <path d="M19 17v4h10v-4" />
      <path d="M20 21h8l-1 17-3 4-3-4-1-17Z" />
      <path d="M20.3 26h7.4M20.6 31h6.8M21 36h6" />
    </>
  ),
  // a full arch on four implants
  "all-on-x": (
    <>
      <path d="M5 21c0-7.7 8.5-13 19-13s19 5.3 19 13" />
      <path d="M5 21c0 2.2 1.4 4 3.2 4h31.6c1.8 0 3.2-1.8 3.2-4" />
      <path d="M11 14.5l2 5M18 11.2l1 6M30 11.2l-1 6M37 14.5l-2 5" />
      <path d="M12 25v13M20 25v14M28 25v14M36 25v13" />
      <path d="M10.5 30h3M10.5 34h3M18.5 31h3M18.5 35h3M26.5 31h3M26.5 35h3M34.5 30h3M34.5 34h3" />
    </>
  ),
  // a tooth with its crown cap
  "porcelain-crowns": (
    <>
      {tooth}
      <path d="M9.6 21.5h28.8" />
      <path d="M14 13.6c2-1.2 4.3-1.8 6.6-1.8" />
    </>
  ),
  // a crowned tooth with a clock: made and placed the same day
  "same-day-crowns": (
    <>
      <g transform="translate(-4 4) scale(0.85)" strokeWidth={2.35}>
        {tooth}
        <path d="M9.6 21.5h28.8" />
      </g>
      <circle cx="38" cy="11" r="7" />
      <path d="M38 7.5V11l2.5 1.5" />
    </>
  ),
  // a denture that clips onto two implants
  "implant-dentures": (
    <>
      <path d="M6 18c0-6.1 8.1-11 18-11s18 4.9 18 11v4H6v-4Z" />
      <path d="M12 12.5l1.5 4M20 9.7l.5 5M28 9.7l-.5 5M36 12.5l-1.5 4" />
      <path d="M15 22v4M33 22v4" />
      <path d="M13 26h4l-.6 14-1.4 2-1.4-2L13 26ZM31 26h4l-.6 14-1.4 2-1.4-2L31 26Z" />
      <path d="M13.2 31h3.6M13.4 36h3.2M31.2 31h3.6M31.4 36h3.2" />
    </>
  ),
  // three teeth joined, the middle one held by its neighbours
  "dental-bridges": (
    <>
      <rect x="4" y="9" width="12" height="17" rx="4.5" />
      <rect x="18" y="9" width="12" height="15" rx="4.5" strokeDasharray="3 2.4" />
      <rect x="32" y="9" width="12" height="17" rx="4.5" />
      <path d="M16 15h2M30 15h2" />
      <path d="M7 26l1.5 13M13 26l-1.5 13M35 26l1.5 13M41 26l-1.5 13" />
    </>
  ),
  // a full denture arch
  dentures: (
    <>
      <path d="M5 34c0-14.4 8.5-26 19-26s19 11.6 19 26" />
      <path d="M12 34c0-9.4 5.4-17 12-17s12 7.6 12 17" />
      <path d="M24 8v9M14.4 12.4l4.2 6M33.6 12.4l-4.2 6M8.6 21.4l6.4 3M39.4 21.4l-6.4 3M6 29.5h6.6M42 29.5h-6.6" />
    </>
  ),
  // a tooth with an inlay set into its top
  "inlays-onlays": (
    <>
      {tooth}
      <path d="M17.5 13.5h13l-2 7h-9l-2-7Z" />
    </>
  ),
  // a tooth showing its root canals
  "root-canal": (
    <>
      {tooth}
      <path d="M20 15v9.5l-2.6 10.5M28 15v9.5l2.6 10.5" />
      <path d="M20 15c1.2-1.2 2.6-1.8 4-1.8s2.8.6 4 1.8" />
    </>
  ),
  // a tooth lifted out
  extractions: (
    <>
      <path d="M15 14c-4 0-7 3.2-7 8 0 4 1.6 6.8 2.8 10.4.8 2.5 1.2 5.3 1.6 8 .3 2 3 2.4 3.8.4 1-2.7 1.5-5.6 2.8-7.4.8-1.2 2.4-1.2 3.2 0 1.3 1.8 1.8 4.7 2.8 7.4.8 2 3.5 1.6 3.8-.4.4-2.7.8-5.5 1.6-8C38.4 28.8 40 26 40 22c0-4.8-3-8-7-8-3.2 0-5.2 1.8-9 1.8S18.2 14 15 14Z" />
      <path d="M24 2v8M20 6l4-4 4 4" />
    </>
  ),
  // a tooth with a filling
  fillings: (
    <>
      {tooth}
      <path d="M19 14.5c1.4 1.6 3 2.4 5 2.4s3.6-.8 5-2.4l-1 5.5h-8l-1-5.5Z" fill="currentColor" fillOpacity="0.18" />
    </>
  ),
  // a toothbrush
  cleanings: (
    <>
      <path d="M3 32h21" />
      <path d="M24 29h17a3 3 0 0 1 3 3v0a3 3 0 0 1-3 3H24" />
      <path d="M27 29v-8M31 29v-9M35 29v-9M39 29v-8" />
      <path d="M8 13l1.6 3.4L13 18l-3.4 1.6L8 23l-1.6-3.4L3 18l3.4-1.6L8 13Z" />
    </>
  ),
  // a tooth with a protective coat
  sealants: (
    <>
      {tooth}
      <path d="M24 12.5l6 2.2v4.4c0 3.6-2.6 6-6 7.2-3.4-1.2-6-3.6-6-7.2v-4.4l6-2.2Z" />
    </>
  ),
  // a drop
  fluoride: (
    <>
      <path d="M24 4c6 8.2 11 13.6 11 20.5a11 11 0 0 1-22 0C13 17.6 18 12.2 24 4Z" />
      <path d="M18.5 26a5.5 5.5 0 0 0 5.5 5.5" />
      <path d="M40 30l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4L40 30Z" />
    </>
  ),
  // a tooth with the gum line and below it
  "deep-cleaning": (
    <>
      {tooth}
      <path d="M4 25c2.7 1.8 5.3 1.8 8 0s5.3-1.8 8 0 5.3 1.8 8 0 5.3-1.8 8 0 5.3 1.8 8 0" />
    </>
  ),
  // a mouthguard
  mouthguards: (
    <>
      <path d="M6 12c0 13.3 8 24 18 24s18-10.7 18-24" />
      <path d="M13 12c0 9 5 16.5 11 16.5S35 21 35 12" />
      <path d="M6 12h7M35 12h7" />
      <path d="M24 28.5V36M17 26l-3.2 5.2M31 26l3.2 5.2" />
    </>
  ),
};

/** The icon for a service (by its slug or its page address); a plain tooth when there is no special one. */
export function ServiceIcon({ service, className = "h-9 w-9" }: { service: string; className?: string }) {
  const slug = service.split("/").filter(Boolean).pop() ?? "";
  return (
    <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      {ICONS[slug] ?? tooth}
    </svg>
  );
}
