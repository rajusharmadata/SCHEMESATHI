/**
 * The AI marks facts like [1] or [2]. Those numbers point to pieces of text inside the prompt,
 * not to the source list we show, so we remove them. The source chips under the answer are the references.
 */
export function cleanAnswerText(text: string): string {
  return text.replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, "").trim();
}
