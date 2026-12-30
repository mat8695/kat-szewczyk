import { defineField, defineType } from "sanity";

// Singleton — see structure.ts, which pins this to a fixed document ID
// ("aboutMe") and opens it directly instead of a creatable list.
export const aboutMeType = defineType({
  name: "aboutMe",
  title: "About me",
  type: "document",
  fields: [
    defineField({
      name: "text",
      title: "Text",
      description: "Shown in the About me panel. Leave a blank line between paragraphs.",
      type: "text",
      rows: 16,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "textMobile",
      title: "Mobile text",
      description: "Optional shorter version for phones. Leave empty to show the text above there too.",
      type: "text",
      rows: 12,
    }),
  ],
  preview: {
    prepare() {
      return { title: "About me" };
    },
  },
});
