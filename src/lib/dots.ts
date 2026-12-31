import type { Lang } from "@/i18n";
import { fill, type LearnText } from "@/i18n-learn";

/** Order of the dots when a cell is laid out in rows of two. */
export const GRID = [1, 4, 2, 5, 3, 6];
export const has = (dots: number, n: number) => Boolean(dots & (1 << (n - 1)));

/** "Dots 1, 2 and 5" */
export function dotNames(dots: number, lang: Lang, t: LearnText) {
  const on = [1, 2, 3, 4, 5, 6].filter((n) => has(dots, n)).map(String);
  // British commas, to match Spanish: no comma before the last one.
  return fill(on.length === 1 ? t.dot : t.dots, { n: new Intl.ListFormat(lang === "en" ? "en-GB" : lang).format(on) });
}
