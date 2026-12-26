/*
 * What a seed run would create (TTR-4330). Pure: no network, no Sanity client, so tests/seed-plan.test.ts loads it.
 *
 * - add-missing: creates the published document <id> where it does not exist yet (its draft is not looked at).
 * - drafts-only: creates the draft drafts.<id> only where neither the published document <id> nor its draft exists.
 *   It never writes a published document, so nothing reaches the live site until someone publishes it in /cms.
 *   This is the only mode TTR OS starts.
 */

export type SeedDoc = { _id: string; _type: string } & Record<string, unknown>;

export const DRAFT_PREFIX = "drafts.";

export const isDraftId = (id: string) => id.startsWith(DRAFT_PREFIX);
export const draftId = (id: string) => (isDraftId(id) ? id : `${DRAFT_PREFIX}${id}`);

/** The ids to ask Sanity about: every document's published id and its draft id. */
export function idsToCheck(docs: SeedDoc[]): string[] {
  return docs.flatMap((d) => [d._id, draftId(d._id)]);
}

/** drafts-only: the documents as drafts, skipping any whose published document or draft already exists. */
export function planDraftsOnly(docs: SeedDoc[], existing: Iterable<string>): SeedDoc[] {
  const have = new Set(existing);
  return docs.filter((d) => !have.has(d._id) && !have.has(draftId(d._id))).map((d) => ({ ...d, _id: draftId(d._id) }));
}

/** add-missing: the documents whose published id does not exist yet (as Sanity's createIfNotExists decides). */
export function planAddMissing(docs: SeedDoc[], existing: Iterable<string>): SeedDoc[] {
  const have = new Set(existing);
  return docs.filter((d) => !have.has(d._id));
}

/** Throws unless every write is a draft: the drafts-only guarantee, checked again right before the commit. */
export function assertDraftsOnly(writes: { _id: string }[]): void {
  const published = writes.filter((d) => !isDraftId(d._id)).map((d) => d._id);
  if (published.length) throw new Error(`drafts-only refuses to write published documents: ${published.join(", ")}`);
}

/** The "would create" lines a dry run prints: a heading with the count, then one exact id per line. */
export function wouldCreateLines(mode: string, writes: { _id: string }[]): string[] {
  const ids = writes.map((d) => d._id).sort();
  return [`${mode} would create ${ids.length} document${ids.length === 1 ? "" : "s"}${ids.length ? ":" : "."}`, ...ids.map((id) => `  ${id}`)];
}
