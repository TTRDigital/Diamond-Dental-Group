import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { EMERGENCY_WORDS, withEmergencyBlocks, withEmergencyWords } from "../lib/data/emergency-words.ts";
import { fallbackPosts } from "../lib/data/posts.ts";
import { fallbackServices } from "../lib/data/services.ts";

const block = (key: string, text: string) => ({ _type: "block", _key: key, style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", marks: [], text }] });
const texts = (body: ReturnType<typeof block>[]) => body.map((b) => b.children.map((c) => c.text).join(""));

describe("when dental swelling is an emergency", () => {
  it("adds the emergency words and the knocked-out tooth as paragraphs of their own on the emergency page", () => {
    const out = withEmergencyBlocks([
      block("a", "Swelling in the face, jaw or gums"),
      block("b", "This list is not complete. If something feels wrong to you, a dentist can look at it and explain what is going on."),
      block("c", "Call a dental office as soon as you can. Explain what happened in plain words."),
    ]);
    assert.deepEqual(out.map((b) => b._key), ["a", "b", "b-1", "b-2", "c"]);
    const t = texts(out);
    assert.match(t[1], /^Go to an emergency room or call 911 if you have swelling that spreads into your face or neck,/);
    assert.match(t[2], /^Knocked out an adult tooth\? /);
    assert.equal(t[3], "This list is not complete. If something feels wrong to you, a dentist can look at it and explain what is going on.");
    assert.match(t[4], /^First look at the signs above/);
    assert.equal(t[4].endsWith("Explain what happened in plain words."), true);
  });

  it("keeps structured data valid, with every answer in it changed", () => {
    const schema = JSON.stringify({ a: "Call a dentist, explain what happened and ask what to do next. If", b: "This list is not complete. If something feels wrong to you, call." });
    const out = JSON.parse(withEmergencyWords(schema));
    assert.match(out.a, /^Go to an emergency room or call 911 .* For anything else, call a dentist,/);
    assert.match(out.b, /^Go to an emergency room .* Knocked out an adult tooth\? .* This list is not complete\./);
  });

  it("finds the old words with other quotes, dashes and spaces", () => {
    assert.match(withEmergencyWords("particularly if it is firm, hot, or spreading toward the eye or down the neck. Swelling that affects swallowing or breathing is an emergency\u00a0– seek immediate care."), /needs a call the same day/);
  });

  it("leaves a text that mentions an emergency room, and any other text, as written", () => {
    for (const s of [...EMERGENCY_WORDS.map(([, now]) => now), "Call us for an appointment."]) assert.equal(withEmergencyWords(s), s);
    const body = [block("a", "Call us for an appointment.\n\nWe are in Roseville."), { _type: "image", _key: "i" }];
    assert.deepEqual(withEmergencyBlocks(body), body);
  });

  it("has none of the old words left in the built-in copy", () => {
    assert.deepEqual(withEmergencyWords(fallbackPosts), fallbackPosts);
    assert.deepEqual(withEmergencyWords(fallbackServices), fallbackServices);
  });
});
