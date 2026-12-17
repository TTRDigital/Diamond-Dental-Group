import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  additionPath,
  applyAdditionToPost,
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
