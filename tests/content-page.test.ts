import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  additionPath,
  applyAdditionToPost,
  applyAdditionToService,
  applyOpening,
  closingIndex,
  hasAddition,
  openingIndex,
  PAGE_ADDITION_QUERY,
  replaceInPara,
  sectionBlocks,
  type PageAdditionDoc,
} from "../lib/content-page.ts";
import { fallbackPosts } from "../lib/data/posts.ts";
import type { RichBlock } from "../lib/types.ts";

const post: { title: string; body: RichBlock[] } = {
  title: "Dental Implant or Bridge",
  body: [
    { style: "p", text: "For many adults an **implant** is often the better choice at [Diamond Dental Group](/about/), close to home." },
    { style: "p", text: "Second paragraph." },
    { style: "h2", text: "What is the difference?" },
    { style: "p", text: "An implant replaces the root." },
    { style: "h2", text: "Frequently asked questions" },
    { style: "p", text: "**Does it hurt?** Not much." },
    { style: "p", text: "**How long does it last?** Years." },
  ],
};

describe("no addition changes nothing", () => {
  for (const add of [null, undefined, {}, { h1: "  " }, { firstSentence: { from: "x" } }, { sections: [{ heading: "" }] }, { sections: [{ heading: "Only a heading" }] }] as (PageAdditionDoc | null | undefined)[]) {
    it(JSON.stringify(add ?? null), () => {
      assert.equal(hasAddition(add), false);
      assert.equal(applyAdditionToPost(post, add), post);
    });
  }
});

describe("replaceInPara", () => {
  it("inside one span keeps its mark", () => assert.equal(replaceInPara("A **big smile** today.", "big smile", "bright smile"), "A **bright smile** today."));
  it("across bold and link spans", () =>
    assert.equal(
      replaceInPara((post.body[0] as { text: string }).text, "an implant is often the better choice at Diamond", "an implant is usually the best choice at Diamond"),
      "For many adults an implant is usually the best choice at Diamond[ Dental Group](/about/), close to home.",
    ));
  it("whole paragraph across marks", () => assert.equal(replaceInPara("**Bold** and [link](/x/).", "Bold and link.", "New words."), "New words."));
  it("whitespace runs count as one space", () => assert.equal(replaceInPara("One  two\nthree", "One two three", "Four"), "Four"));
  it("not found", () => assert.equal(replaceInPara("Hello.", "Goodbye", "x"), null));
  it("keeps link text free of brackets", () => assert.equal(replaceInPara("[Old](/a/)", "Old", "[New]"), "[New](/a/)"));
});

describe("opening words", () => {
  it("skips a leading H2, a list and an italic byline", () => {
    assert.equal(openingIndex([{ style: "h2", text: "Intro" }, { style: "p", text: "*By Dr. Akram Nikpour*" }, { style: "p", text: "First." }]), 2);
    assert.equal(openingIndex([{ style: "p", text: "By Dr. Akram Nikpour, DDS" }, { style: "p", text: "First." }]), 1);
    assert.equal(openingIndex([{ style: "ul", items: ["item"] }, { style: "p", text: "First." }]), 1);
  });
  it("lead sentence goes in front, after the byline", () =>
    assert.deepEqual(applyOpening([{ style: "p", text: "*By Dr. Nikpour*" }, { style: "p", text: "First words." }], { leadSentence: "New lead." }), [
      { style: "p", text: "*By Dr. Nikpour*" },
      { style: "p", text: "New lead. First words." },
    ]));
  it("first sentence found in a later paragraph", () =>
    assert.deepEqual(applyOpening([{ style: "p", text: "One." }, { style: "p", text: "Bio starts here." }], { firstSentence: { from: "Bio starts", to: "Her bio starts" } })[1], {
      style: "p",
      text: "Her bio starts here.",
    }));
  it("a stale first sentence changes nothing", () => {
    const blocks: RichBlock[] = [{ style: "p", text: "Words." }];
    assert.deepEqual(applyOpening(blocks, { firstSentence: { from: "Gone", to: "New" } }), blocks);
  });
});

describe("sections", () => {
  it("heading, Portable Text body, bullets and cards", () =>
    assert.deepEqual(
      sectionBlocks([
        {
          heading: "Caring for your implant",
          body: [
            { _type: "block", _key: "b", style: "normal", markDefs: [{ _key: "l", _type: "link", href: "/services/dental-implants/" }], children: [{ _type: "span", text: "Brush it ", marks: ["strong"] }, { _type: "span", text: "like a tooth", marks: ["l"] }, { _type: "span", text: ".", marks: [] }] },
            { _type: "block", _key: "c", style: "normal", listItem: "bullet", markDefs: [], children: [{ _type: "span", text: "Floss", marks: [] }] },
            { _type: "block", _key: "d", style: "normal", listItem: "bullet", markDefs: [], children: [{ _type: "span", text: "Rinse", marks: [] }] },
            { _type: "block", _key: "e", style: "h3", markDefs: [], children: [{ _type: "span", text: "A small heading", marks: [] }] },
          ],
          bullets: ["See us twice a year", "", null],
          cards: [{ title: "Dental implants", text: "One tooth or many.", href: "/services/dental-implants/" }, { title: "Elsewhere", href: "https://x.com" }, { title: "" }],
        },
        { heading: "Empty section" },
        { heading: "" },
      ]),
      [
        [
          { style: "h2", text: "Caring for your implant" },
          { style: "p", text: "**Brush it **[like a tooth](/services/dental-implants/)." },
          { style: "ul", items: ["Floss", "Rinse"] },
          { style: "p", text: "**A small heading**" },
          { style: "ul", items: ["See us twice a year"] },
          { style: "ul", items: ["[Dental implants](/services/dental-implants/): One tooth or many.", "**Elsewhere**"] },
        ],
      ],
    ));
  it("plain string bodies pass through", () =>
    assert.deepEqual(sectionBlocks([{ heading: "H", body: ["One.", "Two."] }]), [[{ style: "h2", text: "H" }, { style: "p", text: "One." }, { style: "p", text: "Two." }]]));
});

describe("posts", () => {
  it("closing: before the questions", () => assert.equal(closingIndex(post.body), 4));
  it("closing: before a short call to action", () =>
    assert.equal(closingIndex([{ style: "p", text: "Intro." }, { style: "h2", text: "Part" }, { style: "p", text: "Text." }, { style: "h2", text: "Ready to smile?" }, { style: "p", text: "Call us to book." }]), 3));
  it("closing: the end when neither", () => assert.equal(closingIndex([{ style: "p", text: "Intro." }, { style: "h2", text: "Part" }, { style: "p", text: "Text." }]), 3));
  it("H1, opening words and sections", () => {
    const out = applyAdditionToPost(post, {
      h1: "Dental Implant or Bridge in Roseville",
      leadSentence: "Missing one tooth leaves you two good options.",
      sections: [{ heading: "Caring for your implant", body: ["Brush it like a tooth."] }],
    });
    assert.equal(out.title, "Dental Implant or Bridge in Roseville");
    assert.ok((out.body[0] as { text: string }).text.startsWith("Missing one tooth leaves you two good options. For many adults"));
    assert.deepEqual(out.body.slice(4, 7), [{ style: "h2", text: "Caring for your implant" }, { style: "p", text: "Brush it like a tooth." }, { style: "h2", text: "Frequently asked questions" }]);
    assert.equal(out.body.length, post.body.length + 2);
    assert.equal(post.body.length, 7, "the post itself is not changed");
  });
  it("the two built-in posts: sections go before their questions", () => {
    for (const slug of ["dental-implant-or-bridge-which-is-better", "does-a-root-canal-hurt"]) {
      const p = fallbackPosts.find((x) => x.slug === slug);
      assert.ok(p, slug);
      const at = closingIndex(p.body);
      const b = p.body[at];
      assert.ok(b && b.style === "h2" && /^frequently asked questions/i.test(b.text), slug);
    }
  });
});

describe("addresses and query", () => {
  it("normalizes", () => {
    assert.equal(additionPath("blog"), "/blog/");
    assert.equal(additionPath("/blog/x"), "/blog/x/");
    assert.equal(additionPath("/"), "/");
  });
  it("reads one addition by path", () => assert.match(PAGE_ADDITION_QUERY, /_type == "pageAddition" && path == \$path/));
});

// TTR-6053: service pages read page additions (the five stuck page fixes on /services/... were all on service pages).
describe("applyAdditionToService", () => {
  const sv = {
    slug: "extractions",
    name: "Extractions",
    heading: "Tooth",
    headingSuffix: "Extractions",
    sub: "Gentle tooth removal in Roseville when a tooth cannot be saved.",
    whatItIs: ["An extraction removes a tooth that is too damaged to repair.", "We numb the area first and walk you through every step."],
    faqs: [],
  };

  it("no addition, or an empty one: the same page and no sections", () => {
    for (const add of [null, undefined, {}, { h1: "  " }, { firstSentence: { from: "x", to: "" } }] as (PageAdditionDoc | null | undefined)[]) {
      const r = applyAdditionToService(sv, add);
      assert.equal(r.service, sv);
      assert.deepEqual(r.sections, []);
    }
  });

  it("h1 replaces the heading and its suffix; nothing else moves", () => {
    const r = applyAdditionToService(sv, { h1: "Tooth Extractions in Roseville, CA" });
    assert.deepEqual([r.service.heading, r.service.headingSuffix], ["Tooth Extractions in Roseville, CA", ""]);
    assert.equal(`${r.service.heading} ${r.service.headingSuffix}`.trim(), "Tooth Extractions in Roseville, CA");
    assert.equal(r.service.sub, sv.sub);
    assert.deepEqual(r.service.whatItIs, sv.whatItIs);
    assert.equal(sv.heading, "Tooth", "the original is not changed");
  });

  it("firstSentence is found in the line under the H1 first, then in What it is; not found: nothing changes", () => {
    const inSub = applyAdditionToService(sv, { firstSentence: { from: "Gentle tooth removal in Roseville", to: "Gentle, same-day tooth removal in Roseville, CA," } });
    assert.equal(inSub.service.sub, "Gentle, same-day tooth removal in Roseville, CA, when a tooth cannot be saved.");
    assert.deepEqual(inSub.service.whatItIs, sv.whatItIs);
    const inWhat = applyAdditionToService(sv, { firstSentence: { from: "We numb the area first", to: "We numb the area fully first" } });
    assert.equal(inWhat.service.sub, sv.sub);
    assert.equal(inWhat.service.whatItIs[1], "We numb the area fully first and walk you through every step.");
    const stale = applyAdditionToService(sv, { firstSentence: { from: "words no longer on the page", to: "new words" } });
    assert.equal(stale.service, sv, "a stale draft never garbles the page");
  });

  it("leadSentence goes in front of the line under the H1; sections come back as blocks", () => {
    const r = applyAdditionToService(sv, {
      leadSentence: "Most extractions take under an hour.",
      sections: [{ heading: "Recovery after an extraction", body: ["Rest for a day and keep the area clean."], bullets: ["Soft foods", "No straws for a week"] }, { heading: "  " }],
    });
    assert.equal(r.service.sub, `Most extractions take under an hour. ${sv.sub}`);
    assert.deepEqual(r.sections, [[
      { style: "h2", text: "Recovery after an extraction" },
      { style: "p", text: "Rest for a day and keep the area clean." },
      { style: "ul", items: ["Soft foods", "No straws for a week"] },
    ]]);
  });

  it("with no line under the H1, the opening words start in What it is", () => {
    const r = applyAdditionToService({ ...sv, sub: "" }, { leadSentence: "Most extractions take under an hour." });
    assert.equal(r.service.sub, "");
    assert.equal(r.service.whatItIs[0], "Most extractions take under an hour. An extraction removes a tooth that is too damaged to repair.");
  });
});
