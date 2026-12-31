// A4 sheets in millimetres. The punch template is mirrored: it is punched from the back.
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { CreateText } from "@/i18n-create";
import type { Cell } from "./braille";
import { H, LAYOUT, MARGIN, paginate, W, type Sheet, type Size } from "./layout";

export { paginate, type Sheet, type Size };

const PT = 72 / 25.4;
const INK = rgb(0.07, 0.15, 0.23);
const RED = rgb(0.79, 0.13, 0.18);
const GRAY = rgb(0.32, 0.4, 0.48);

/** The built-in font only has Western characters. */
const printable = (text: string, font: PDFFont) => {
  const known = new Set(font.getCharacterSet());
  return [...text].filter((c) => known.has(c.codePointAt(0)!)).join("");
};

function tools(regular: PDFFont) {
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
  /** A 5 cm line to check that the page was not scaled. */
  const ruler = (page: PDFPage, text: string) => {
    stroke(page, MARGIN, 282, MARGIN + 50, 282);
    stroke(page, MARGIN, 280, MARGIN, 284);
    stroke(page, MARGIN + 50, 280, MARGIN + 50, 284);
    write(page, text, MARGIN + 54, 283.5, 11);
  };
  return { write, stroke, ruler };
}

export async function makePdf(paragraphs: Cell[][], sheet: Sheet, size: Size, title: string, t: CreateText["print"]) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const punch = sheet === "punch";
  const layout = LAYOUT[sheet][size];
  const pages = paginate(paragraphs, sheet, size);
  doc.setTitle(`${punch ? t.punch : t.reading}: ${title}`);

  const { write, stroke, ruler } = tools(regular);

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
      ruler(page, t.ruler);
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

/** One letter as a cell that fills the sheet. Not mirrored: things are glued on the front. */
export async function makeGiantPdf({ dots }: Cell, text: { title: string; how: string; ruler: string }) {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const { write, ruler } = tools(regular);
  const page = doc.addPage([W * PT, H * PT]);
  doc.setTitle(text.title);
  write(page, text.title, MARGIN, 20, 22, bold);
  write(page, text.how, MARGIN, 28, 13);
  for (let d = 0; d < 6; d++) {
    const x = W / 2 + (d < 3 ? -37 : 37);
    const y = 76 + (d % 3) * 74;
    const on = Boolean(dots & (1 << d));
    page.drawCircle({
      x: x * PT, y: (H - y) * PT, size: 27 * PT,
      borderColor: on ? INK : GRAY, borderWidth: on ? 5 : 1.2,
      ...(on ? {} : { borderDashArray: [5, 6] }),
    });
    write(page, `${d + 1}`, x, y + 3.5, on ? 30 : 20, on ? bold : regular, "center");
  }
  ruler(page, text.ruler);
  return doc.save();
}
