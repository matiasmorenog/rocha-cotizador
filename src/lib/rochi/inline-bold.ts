/**
 * Split assistant text on `**bold**` spans. The model sometimes emits bold
 * despite the prompt; render it instead of showing raw asterisks.
 */
export type RochiTextSegment = { text: string; bold: boolean };

export function splitRochiBold(text: string): RochiTextSegment[] {
  const out: RochiTextSegment[] = [];
  const re = /\*\*([^*\n]+?)\*\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start), bold: false });
    out.push({ text: m[1]!, bold: true });
    last = start + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), bold: false });
  return out;
}
