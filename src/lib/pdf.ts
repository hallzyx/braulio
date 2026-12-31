// A4 sheets in millimetres. The punch template is mirrored: it is punched from the back.
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { CreateText } from "@/i18n-create";
import { wrap, type Cell } from "./braille";

export type Size = "jumbo" | "real";
export type Sheet = "punch" | "reading";

const W = 210;
const H = 297;
const MARGIN = 16;
const PT = 72 / 25.4;
const INK = rgb(0.07, 0.15, 0.23);
const RED = rgb(0.79, 0.13, 0.18);

type Layout = { dot: number; cell: number; line: number; radius: number; top: number; bottom: number };

const LAYOUT: Record<Sheet, Record<Size, Layout>> = {
  punch: {
    jumbo: { dot: 3.5, cell: 8.4, line: 14, radius: 0.9, top: 50, bottom: 250 },
    real: { dot: 2.5, cell: 6, line: 10, radius: 0.7, top: 50, bottom: 250 },
  },
  reading: {
    jumbo: { dot: 3.5, cell: 8.4, line: 20, radius: 1.3, top: 46, bottom: 274 },
    real: { dot: 2.5, cell: 6, line: 15, radius: 0.8, top: 46, bottom: 274 },
  },
};

export function paginate(paragraphs: Cell[][], sheet: Sheet, size: Size) {
  const { dot, cell, line, top, bottom } = LAYOUT[sheet][size];
  const width = Math.floor((W - 2 * MARGIN - dot) / cell) + 1;
  const height = Math.floor((bottom - top - 2 * dot) / line) + 1;
  // The title is followed by an empty line.
  const lines = paragraphs.flatMap((p, i) => (i === 0 ? [...wrap(p, width), []] : wrap(p, width)));
  return Array.from({ length: Math.ceil(lines.length / height) }, (_, i) => lines.slice(i * height, (i + 1) * height));
}

/** The built-in font only has Western characters. */
const printable = (text: string, font: PDFFont) => {
  const known = new Set(font.getCharacterSet());
  return [...text].filter((c) => known.has(c.codePointAt(0)!)).join("");
};

export async function makePdf(paragraphs: Cell[][], sheet: Sheet, size: Size, title: string, t: CreateText["print"]) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const punch = sheet === "punch";
  const layout = LAYOUT[sheet][size];
  const pages = paginate(paragraphs, sheet, size);
  doc.setTitle(`${punch ? t.punch : t.reading}: ${title}`);

  const write = (page: PDFPage, text: string, x: number, y: number, points: number, font = regular, align: "left" | "center" | "right" = "left") => {
    let value = printable(text, font);
    let fit = points;
    while (font.widthOfTextAtSize(value, fit) > (W - 2 * MARGIN) * PT && fit > 8) fit -= 0.5;
    const width = font.widthOfTextAtSize(value, fit);
    if (width > (W - 2 * MARGIN) * PT) value = value.slice(0, 80);
    const shift = align === "left" ? 0 : align === "center" ? width / 2 : width;
    page.drawText(value, { x: x * PT - shift, y: (H - y) * PT, size: fit, font, color: INK });
  };
  const stroke = (page: PDFPage, x1: number, y1: number, x2: number, y2: number, color = INK) =>
    page.drawLine({ start: { x: x1 * PT, y: (H - y1) * PT }, end: { x: x2 * PT, y: (H - y2) * PT }, thickness: 1.5, color });

  pages.forEach((lines, n) => {
    const page = doc.addPage([W * PT, H * PT]);
    write(page, punch ? t.punch : t.reading, MARGIN, 20, 22, bold);
    write(page, `${title}. ${t.sheet.replace("{n}", `${n + 1}`).replace("{total}", `${pages.length}`)}. ${size === "jumbo" ? t.jumbo : t.real}.`, MARGIN, 28, 13);
    if (punch) {
      write(page, t.start, W - MARGIN, 40, 13, bold, "right");
      stroke(page, W - 20, 42, W - 20, 47, RED);
      stroke(page, W - 22, 45, W - 20, 47, RED);
      stroke(page, W - 18, 45, W - 20, 47, RED);
      write(page, t.how, MARGIN, 264, 11);
      write(page, t.flip, MARGIN, 270, 11);
      stroke(page, MARGIN, 282, MARGIN + 50, 282);
      stroke(page, MARGIN, 280, MARGIN, 284);
      stroke(page, MARGIN + 50, 280, MARGIN + 50, 284);
      write(page, t.ruler, MARGIN + 54, 283.5, 11);
    } else {
      write(page, t.read, MARGIN, 37, 11);
    }
    lines.forEach((line, row) => line.forEach(({ dots, ch }, column) => {
      const left = MARGIN + column * layout.cell;
      const top = layout.top + row * layout.line;
      for (let d = 0; d < 6; d++) {
        if (!(dots & (1 << d))) continue;
        const x = left + (d < 3 ? 0 : layout.dot);
        page.drawCircle({
          x: (punch ? W - x : x) * PT,
          y: (H - top - (d % 3) * layout.dot) * PT,
          size: layout.radius * PT,
          ...(punch ? { borderColor: INK, borderWidth: 0.8 } : { color: INK }),
        });
      }
      if (!punch && ch) write(page, ch, left + layout.dot / 2, top + 2 * layout.dot + 6, size === "jumbo" ? 14 : 10, bold, "center");
    }));
  });
  return doc.save();
}
