// Where braille goes on an A4 sheet, in millimetres. The PDFs, the kit figures and the reading guide all share it.
import { wrap, type Cell } from "./braille";

export type Size = "jumbo" | "real";
export type Sheet = "punch" | "reading";
export const SIZES: Size[] = ["jumbo", "real"];

export const W = 210;
export const H = 297;
export const MARGIN = 16;

type Layout = { dot: number; cell: number; line: number; radius: number; top: number; bottom: number };

export const LAYOUT: Record<Sheet, Record<Size, Layout>> = {
  punch: {
    jumbo: { dot: 3.5, cell: 8.4, line: 14, radius: 0.9, top: 50, bottom: 250 },
    real: { dot: 2.5, cell: 6, line: 10, radius: 0.7, top: 50, bottom: 250 },
  },
  reading: {
    jumbo: { dot: 3.5, cell: 8.4, line: 20, radius: 1.3, top: 46, bottom: 274 },
    real: { dot: 2.5, cell: 6, line: 15, radius: 0.8, top: 46, bottom: 274 },
  },
};

/** How many cells fit on a line and how many lines on a sheet. */
export function capacity(sheet: Sheet, size: Size) {
  const { dot, cell, line, top, bottom } = LAYOUT[sheet][size];
  return {
    cells: Math.floor((W - 2 * MARGIN - dot) / cell) + 1,
    lines: Math.floor((bottom - top - 2 * dot) / line) + 1,
  };
}

export function paginate(paragraphs: Cell[][], sheet: Sheet, size: Size) {
  const { cells, lines: height } = capacity(sheet, size);
  // The title is followed by an empty line.
  const lines = paragraphs.flatMap((p, i) => (i === 0 ? [...wrap(p, cells), []] : wrap(p, cells)));
  return Array.from({ length: Math.ceil(lines.length / height) }, (_, i) => lines.slice(i * height, (i + 1) * height));
}

/** Rough count of punched sheets for a story not written yet, with words of five letters. */
export function roughSheets(characters: number, pages: number, size: Size) {
  const cells = (count: number): Cell[] => Array.from({ length: count }, (_, i) => ({ dots: i % 6 === 5 ? 0 : 1, ch: "" }));
  const page = cells(Math.round(characters / pages) + 1);
  return paginate([cells(14), ...Array.from({ length: pages }, () => page)], "punch", size).length;
}
