/** Splits CMS text into paragraphs on blank lines. */
export function splitParagraphs(text: string | undefined): string[] {
  return (text ?? "")
    .split(/\r?\n[ \t]*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}
