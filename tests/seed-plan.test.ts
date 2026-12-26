import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertDraftsOnly, idsToCheck, planAddMissing, planDraftsOnly, wouldCreateLines, type SeedDoc } from "../scripts/seed-plan.ts";

const docs: SeedDoc[] = [
  { _id: "homePage", _type: "homePage" },
  { _id: "post-new", _type: "post" },
  { _id: "post-drafted", _type: "post" },
  { _id: "service-invisalign", _type: "service" },
];
/** homePage is published, post-drafted exists only as a draft, the other two exist nowhere. */
const existing = ["homePage", "drafts.post-drafted"];

describe("drafts-only", () => {
  const plan = planDraftsOnly(docs, existing);
  it("a document whose draft exists is skipped", () => assert.ok(!plan.some((d) => d._id.endsWith("post-drafted"))));
  it("a document that is published is skipped", () => assert.ok(!plan.some((d) => d._id.endsWith("homePage"))));
  it("creates drafts only for documents that exist nowhere", () => assert.deepEqual(plan.map((d) => d._id), ["drafts.post-new", "drafts.service-invisalign"]));
  it("nothing is published: every write is a draft", () => {
    assert.ok(plan.every((d) => d._id.startsWith("drafts.")));
    assert.doesNotThrow(() => assertDraftsOnly(plan));
  });
  it("the guard refuses a published id", () => assert.throws(() => assertDraftsOnly([...plan, { _id: "homePage" }]), /refuses to write published documents: homePage/));
  it("the built documents themselves are not changed", () => assert.equal(docs[1]._id, "post-new"));
  it("asks Sanity about both the published id and the draft id", () =>
    assert.deepEqual(idsToCheck(docs.slice(0, 2)), ["homePage", "drafts.homePage", "post-new", "drafts.post-new"]));
});

describe("add-missing", () => {
  it("looks at published ids only, as before", () => assert.deepEqual(planAddMissing(docs, existing).map((d) => d._id), ["post-new", "post-drafted", "service-invisalign"]));
});

describe("dry run output", () => {
  it("prints the exact ids it would create", () =>
    assert.deepEqual(wouldCreateLines("drafts-only", planDraftsOnly(docs, existing)), ["drafts-only would create 2 documents:", "  drafts.post-new", "  drafts.service-invisalign"]));
  it("says so when there is nothing to create", () => assert.deepEqual(wouldCreateLines("drafts-only", []), ["drafts-only would create 0 documents."]));
});
