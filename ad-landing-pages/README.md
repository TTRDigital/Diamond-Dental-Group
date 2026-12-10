# ad-landing-pages (placeholder on this branch)

The Vercel project "diamond-ad-pages" builds from this folder (its Root Directory). The real ad pages live on the
branch `claude/diamond-ad-pages`, which has its own `vercel.json` and pages here.

On every other branch this folder only holds a `vercel.json` whose ignore step skips that project's build. Before it
existed, that project tried to build every main-site branch, found no folder and failed, so each main-site pull request
showed a red Vercel check and spent build minutes for nothing. The main site does not use this folder. Same fix as
Pro Wildlife's (TTR-2525).

Ad page branches made from `claude/diamond-ad-pages` carry that branch's real `vercel.json`, so their previews still
build. If `claude/diamond-ad-pages` is ever merged into the main site's branch, keep that branch's `vercel.json` and
this README can go.
