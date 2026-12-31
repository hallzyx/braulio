// How many A4 sheets come out of a piece of card, and where to cut. Everything is in whole millimetres.
const SHORT = 210;
const LONG = 297;
export const MAX_CM = 200;

type Part = { x: number; y: number; width: number; height: number; w: number; h: number; columns: number; rows: number };
/** `where` says which piece the marks go on: the whole card, the first strip or what is left. */
export type CutStep =
  | { kind: "none" | "join" }
  | { kind: "splitWide" | "splitTall"; at: number }
  | { kind: "wide" | "tall"; where: "whole" | "strip" | "rest"; marks: number[] };
export type CutPlan = { count: number; sheets: { x: number; y: number; w: number; h: number }[]; steps: CutStep[] };

/** Accepts a decimal comma or point. Returns null for anything that is not a size. */
export function parseCm(text: string): number | null {
  const clean = text.trim().replace(",", ".");
  if (!/^\d+(\.\d*)?$/.test(clean)) return null;
  return Number(clean) || null;
}

/** Best of one block of sheets, or two blocks with the sheets turned in the second. */
export function planCut(widthCm: number, heightCm: number): CutPlan {
  const [width, height] = [widthCm, heightCm].map((cm) => Math.floor(cm * 10 + 1e-6));
  const block = (x: number, y: number, pieceW: number, pieceH: number, w: number, h: number): Part =>
    ({ x, y, width: pieceW, height: pieceH, w, h, columns: Math.floor(pieceW / w), rows: Math.floor(pieceH / h) });

  let best: { parts: Part[]; count: number; split?: CutStep } = { parts: [], count: 0 };
  const consider = (all: Part[], split: CutStep) => {
    const parts = all.filter((p) => p.columns * p.rows > 0);
    const count = parts.reduce((sum, p) => sum + p.columns * p.rows, 0);
    if (count > best.count || (count === best.count && parts.length < best.parts.length)) {
      best = { parts, count, split: parts.length > 1 ? split : undefined };
    }
  };
  for (const [w, h] of [[SHORT, LONG], [LONG, SHORT]]) {
    // A single block keeps the whole card as its piece, so no strip is mentioned.
    consider([block(0, 0, width, height, w, h)], { kind: "none" });
    for (let at = w; at < width; at += w) {
      consider([block(0, 0, at, height, w, h), block(at, 0, width - at, height, h, w)], { kind: "splitWide", at });
    }
    for (let at = h; at < height; at += h) {
      consider([block(0, 0, width, at, w, h), block(0, at, width, height - at, h, w)], { kind: "splitTall", at });
    }
  }

  const { parts, count, split } = best;
  const steps: CutStep[] = split ? [split] : [];
  parts.forEach((p, i) => {
    const where = parts.length === 1 ? "whole" : i === 0 ? "strip" : "rest";
    // A mark on the edge of the piece is not a cut.
    const marks = (step: number, times: number, edge: number) =>
      Array.from({ length: times }, (_, n) => step * (n + 1)).filter((mark) => mark < edge);
    const wide = marks(p.w, p.columns, p.width);
    const tall = marks(p.h, p.rows, p.height);
    if (wide.length) steps.push({ kind: "wide", where, marks: wide });
    if (tall.length) steps.push({ kind: "tall", where, marks: tall });
  });
  steps.push({ kind: count && !steps.length ? "none" : "join" });
  const sheets = parts.flatMap((p) =>
    Array.from({ length: p.columns * p.rows }, (_, n) => ({
      x: p.x + (n % p.columns) * p.w, y: p.y + Math.floor(n / p.columns) * p.h, w: p.w, h: p.h,
    })));
  return { count, sheets, steps };
}
