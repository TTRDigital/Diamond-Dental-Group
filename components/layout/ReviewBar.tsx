import { draftsOn } from "@/lib/sanity/fetch";

/*
 * TTR OS's "Suggest a change" bar (TTR-585): the client highlights words on a draft and leaves notes for TTR. It loads
 * on Vercel preview deployments, and on production only in Draft Mode, which only the signed /api/preview link turns on
 * (the TTR OS review links). Normal visitors on the live site never get it. It does nothing unless the page was opened
 * from the client's private review link (a review token after #). The Vercel CSP (vercel.json) already allows
 * ttr-portal.vercel.app; the SiteGround export has no Draft Mode, so it never loads there.
 */
export async function ReviewBar() {
  const show = process.env.VERCEL_ENV === "preview" || (await draftsOn());
  return show ? <script defer src="https://ttr-portal.vercel.app/api/site/notes/bar" /> : null;
}
