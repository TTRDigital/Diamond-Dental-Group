import { defineArrayMember, defineField, defineType } from "sanity";

/** Text for an added section: paragraphs, H3s, lists, bold and links (the site shows them in its own block format). */
const sectionText = defineArrayMember({
  type: "block",
  styles: [
    { title: "Normal", value: "normal" },
    { title: "H3", value: "h3" },
  ],
  lists: [
    { title: "Bullet", value: "bullet" },
    { title: "Number", value: "number" },
  ],
  marks: {
    decorators: [{ title: "Bold", value: "strong" }],
    annotations: [
      defineArrayMember({
        name: "link",
        type: "object",
        title: "Link",
        fields: [defineField({ name: "href", title: "Address", type: "string" })],
      }),
    ],
  },
});

/**
 * One added section (TTR OS). Deliberately flat so TTR OS can write it in one go, in the same shape as on the Alpha, Ideal
 * and Beverly Hills sites. The site prints it as an H2 with its text, its bullets as a list and its cards as a list.
 */
export const contentSection = defineType({
  name: "contentSection",
  title: "Section",
  type: "object",
  fields: [
    defineField({ name: "heading", title: "Heading (H2)", type: "string", validation: (r) => r.required() }),
    defineField({ name: "body", title: "Text", type: "array", of: [sectionText] }),
    defineField({ name: "bullets", title: "Bullet points (optional)", type: "array", of: [defineArrayMember({ type: "string" })] }),
    defineField({
      name: "cards",
      title: "Cards (optional, 2 to 6)",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          name: "contentCard",
          title: "Card",
          fields: [
            defineField({ name: "title", type: "string", validation: (r) => r.required() }),
            defineField({ name: "text", type: "text", rows: 3 }),
            defineField({ name: "href", title: "Link (optional)", type: "string", description: "A page on this site, e.g. /services/dental-implants/" }),
          ],
          preview: { select: { title: "title", subtitle: "text" } },
        }),
      ],
    }),
  ],
  preview: { select: { title: "heading" } },
});

/**
 * An addition to one of the site's pages, keyed by its address (TTR OS approved page changes, TTR-3983). Made for the posts
 * whose H1 and opening words are built in code (lib/data/posts.ts). The page keeps its own copy; the addition can replace its
 * H1, change one sentence in the opening words or put one in front of them, and adds sections before the post's questions
 * (lib/content-page.ts). Nothing on the live page changes until the addition is published; a signed TTR OS preview shows
 * the draft.
 */
export const pageAddition = defineType({
  name: "pageAddition",
  title: "Page addition",
  type: "document",
  fields: [
    defineField({
      name: "path",
      title: "Page address",
      type: "string",
      description: "The existing page this adds to, e.g. /blog/does-a-root-canal-hurt/. It never creates a page.",
      validation: (r) => r.required().regex(/^\/([a-z0-9-]+\/)*$/, { name: "lowercase address with slashes" }),
    }),
    defineField({ name: "h1", title: "New main heading (optional)", type: "string", description: "Replaces the page's H1 text. Leave empty to keep it." }),
    defineField({
      name: "firstSentence",
      title: "Change one sentence in the opening words (optional)",
      type: "object",
      description: "The exact text in From becomes To. If From is not found on the page, nothing changes.",
      fields: [defineField({ name: "from", title: "From", type: "text", rows: 2 }), defineField({ name: "to", title: "To", type: "text", rows: 2 })],
    }),
    defineField({ name: "leadSentence", title: "New first sentence (optional)", type: "text", rows: 2, description: "Shown in front of the page's opening words, which stay." }),
    defineField({ name: "sections", title: "Added sections", type: "array", of: [defineArrayMember({ type: "contentSection" })], description: "Shown before the page's questions and closing call to action." }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: "path", subtitle: "h1" } },
});
