// Braille comes from Liblouis, running in the browser. Never from the AI.
import type { Lang } from "@/i18n";
import type { Story } from "./story";

/** `dots` has bit 0 for dot 1 up to bit 5 for dot 6. `ch` is empty under capital and number signs. */
export type Cell = { dots: number; ch: string };

type Louis = {
  FS: { mkdir(path: string): void; createDataFile(dir: string, name: string, data: Uint8Array, read: boolean, write: boolean): void };
  ccall(name: string, returns: string, types: string[], args: unknown[]): number;
  _malloc(bytes: number): number;
  _free(pointer: number): void;
  getValue(pointer: number, type: "i16" | "i32"): number;
  setValue(pointer: number, value: number, type: "i32"): void;
  stringToUTF16(text: string, pointer: number, max: number): void;
};

const TABLE: Record<Lang, string> = { es: "es-g1.ctb", en: "en-ueb-g1.ctb" };
const DIR = "/liblouis/tables";
/** Liblouis mode that returns dot patterns instead of characters of a braille code. */
const DOTS_IO = 4;

let engine: Promise<Louis> | null = null;

async function start(): Promise<Louis> {
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/liblouis/liblouis.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Liblouis did not load"));
    document.head.append(script);
  });
  const louis = (window as unknown as { liblouisBuild: Louis }).liblouisBuild;
  const get = async (url: string) => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} answered ${res.status}`);
    return res;
  };
  const names: string[] = await (await get("/liblouis/tables.json")).json();
  louis.FS.mkdir("/liblouis");
  louis.FS.mkdir(DIR);
  await Promise.all(names.map(async (name) => {
    const data = new Uint8Array(await (await get(`/liblouis/tables/${name}`)).arrayBuffer());
    louis.FS.createDataFile(DIR, name, data, true, false);
  }));
  louis.ccall("lou_setDataPath", "number", ["string"], ["/"]);
  return louis;
}

export async function translate(text: string, lang: Lang): Promise<Cell[]> {
  engine ??= start().catch((error) => {
    engine = null;
    throw error;
  });
  const louis = await engine;
  const source = text.normalize("NFC").replace(/\s+/g, " ").trim();
  const max = source.length * 4 + 32;
  const input = louis._malloc((source.length + 1) * 2);
  const output = louis._malloc(max * 2);
  const inLength = louis._malloc(4);
  const outLength = louis._malloc(4);
  const positions = louis._malloc(max * 4);
  try {
    louis.stringToUTF16(source, input, (source.length + 1) * 2);
    louis.setValue(inLength, source.length, "i32");
    louis.setValue(outLength, max, "i32");
    const ok = louis.ccall("lou_translate", "number", ["string", ...Array(10).fill("number")],
      [TABLE[lang], input, inLength, output, outLength, 0, 0, 0, positions, 0, DOTS_IO]);
    if (!ok) throw new Error("Liblouis could not translate");
    const length = louis.getValue(outLength, "i32");
    const at = Array.from({ length }, (_, i) => louis.getValue(positions + i * 4, "i32"));
    return at.map((position, i) => {
      const dots = louis.getValue(output + i * 2, "i16") & 0x3f;
      // A sign placed before a letter maps to the same position as the letter.
      const sign = at[i + 1] === position;
      return { dots, ch: !dots || sign ? "" : source.slice(position, at.slice(i + 1).find((next) => next > position) ?? source.length).trim() };
    });
  } finally {
    [input, output, inLength, outLength, positions].forEach((pointer) => louis._free(pointer));
  }
}

/** The title and then each page, as they are printed. */
export async function translateStory(story: Story, lang: Lang) {
  const paragraphs: Cell[][] = [];
  for (const text of [story.title, ...story.pages]) paragraphs.push(await translate(text, lang));
  return paragraphs;
}

/** Breaks between words; a word longer than a line is cut. */
export function wrap(cells: Cell[], width: number): Cell[][] {
  const lines: Cell[][] = [];
  let line: Cell[] = [];
  const words = cells.reduce<Cell[][]>((all, cell) => {
    if (cell.dots) all[all.length - 1].push(cell);
    else all.push([]);
    return all;
  }, [[]]);
  for (const word of words.filter((w) => w.length)) {
    if (line.length && line.length + 1 + word.length > width) {
      lines.push(line);
      line = [];
    }
    if (line.length) line.push({ dots: 0, ch: "" });
    line.push(...word);
    while (line.length > width) lines.push(line.splice(0, width));
  }
  if (line.length) lines.push(line);
  return lines;
}
