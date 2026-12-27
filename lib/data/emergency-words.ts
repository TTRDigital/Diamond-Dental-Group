/*
 * When dental swelling is an emergency. In rare cases a tooth infection closes the airway, so wherever a page tells a patient with
 * swelling or an abscess to call a dentist, it also says when to go to an emergency room instead. The words follow the
 * practice's own on /dentist-roseville-ca/ and in the article /blog/does-a-root-canal-hurt/.
 *
 * Sanity's text wins over lib/data, so these exact old words are changed as the content is read (lib/content.ts). A text
 * that already mentions an emergency room is shown as it was written in /cms.
 */
const EMERGENCY =
  "Go to an emergency room or call 911 if you have swelling that spreads into your face or neck, a fever along with dental swelling, or trouble swallowing or breathing. Do not wait for a dental appointment.";

const KNOCKED_OUT =
  "Knocked out an adult tooth? Hold it by the part you chew with, not the root. If it is dirty, rinse it gently with milk or your own spit, and do not scrub it. If you can, put it back in the socket and bite gently on a clean cloth to hold it there. If you cannot, keep it in milk, or in a cup with your own spit. Get to a dentist right away. If we are closed, go to an emergency room. Do not put a baby tooth back in.";

/** The words in Sanity → the words shown. A blank line starts a new paragraph. */
export const EMERGENCY_WORDS: [string, string][] = [
  // /emergency-dentist-antelope/ (only in Sanity): under the list of urgent problems, the first step, and two questions
  ["This list is not complete. If something feels wrong to you,", `${EMERGENCY}\n\n${KNOCKED_OUT}\n\nThis list is not complete. If something feels wrong to you,`],
  [
    "Call a dental office as soon as you can. Explain what happened",
    "First look at the signs above that need an emergency room or 911. If you have none of them, call a dental office as soon as you can. Explain what happened",
  ],
  ["Call a dentist, explain what happened and ask what to do next.", `${EMERGENCY} For anything else, call a dentist, explain what happened and ask what to do next.`],
  [
    "If a problem with your teeth, gums or mouth feels urgent, treat it as one and call.",
    "If a problem with your teeth, gums or mouth feels urgent, treat it as one and call. If swelling spreads into your face or neck, you have a fever with it, or you have trouble swallowing or breathing, go to an emergency room or call 911 instead.",
  ],
  // /blog/dental-implant-pain-what-is-normal/
  [
    "particularly if it is firm, hot, or spreading toward the eye or down the neck. Swelling that affects swallowing or breathing is an emergency — seek immediate care.",
    "particularly if it is firm or hot, needs a call the same day. On any day, go to an emergency room or call 911 if swelling spreads toward the eye or down the neck, if it gets worse and you have a fever, or if you have trouble swallowing or breathing.",
  ],
  // /blog/what-to-eat-after-dental-implant-surgery/
  [
    "Contact your dentist promptly if you notice:",
    "**Go to an emergency room or call 911** if swelling spreads toward the eye or down the neck, if it gets worse and you have a fever, or if you have trouble swallowing or breathing. For anything else, contact your dentist promptly if you notice:",
  ],
  // /services/root-canal/: "What happens if I wait?"
  [
    "abscesses, and eventually tooth loss. Early treatment is easier, cheaper, and more comfortable.",
    "abscesses, and eventually tooth loss. Early treatment is easier, cheaper, and more comfortable. In some cases the infection can become life-threatening. If swelling spreads into your face or neck, you have a fever along with it, or you have trouble swallowing or breathing, go to an emergency room or call 911.",
  ],
];

/** The same length as the text, so a place found in it is the same place in the text: curly or straight quotes, any dash, any space. */
const flat = (s: string) => s.replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/\s/g, " ");
const WORDS = EMERGENCY_WORDS.map(([old, now]) => ({ old: flat(old), now }));

/** `newParagraph`: what a blank line in the new words becomes. */
function reword(text: string, newParagraph: string): string {
  if (/emergency room/i.test(text)) return text;
  return WORDS.reduce((t, { old, now }) => {
    const at = flat(t).indexOf(old);
    return at < 0 ? t : t.slice(0, at) + now.replaceAll("\n\n", newParagraph) + t.slice(at + old.length);
  }, text);
}

/** Any content with the words above in place. Plain text and structured data stay one paragraph. */
export function withEmergencyWords<T>(v: T): T {
  if (typeof v === "string") return reword(v, " ") as T;
  if (Array.isArray(v)) return v.map(withEmergencyWords) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, withEmergencyWords(x)])) as T;
  return v;
}

type Block = { _key?: string; children?: { text?: string }[] };

/** Portable Text with the words above in place, where a new paragraph is a block of its own. */
export function withEmergencyBlocks<B extends Block>(body: B[]): B[] {
  return body.flatMap((block) => {
    if (!block.children?.some(({ text = "" }) => reword(text, "") !== text)) return [block];
    const paragraphs: NonNullable<Block["children"]>[] = [[]];
    for (const span of block.children) {
      reword(span.text ?? "", "\n\n").split("\n\n").forEach((text, i) => {
        if (i) paragraphs.push([]);
        paragraphs[paragraphs.length - 1].push({ ...span, text });
      });
    }
    return paragraphs.map((children, i) => ({ ...block, _key: i ? `${block._key}-${i}` : block._key, children }));
  });
}
