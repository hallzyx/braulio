"use client";

import { useCallback, useState } from "react";
import { materials, type Material } from "@/art/kit";
import type { Lang } from "@/i18n";
import { createText } from "@/i18n-create";
import { fill, type LearnText } from "@/i18n-learn";
import { translate, type Cell } from "@/lib/braille";
import { dotNames, GRID, has } from "@/lib/dots";
import { download, fileName } from "@/lib/download";
import { capacity, LAYOUT, type Size } from "@/lib/layout";
import { Art } from "./Art";
import { Listen } from "./Listen";
import { useBraille } from "./useBraille";

const LETTERS: Record<Lang, string[]> = {
  es: [..."abcdefghijklmnñopqrstuvwxyzáéíóúü"],
  en: [..."abcdefghijklmnopqrstuvwxyz"],
};
const ROWS = 3;

/** Same scale for jumbo and real size, so the difference between them is true. */
function Sample({ dots, size }: { dots: number; size: Size | "giant" }) {
  const { dot, radius } = size === "giant" ? { dot: 9, radius: 3.6 } : LAYOUT.reading[size];
  const [w, h] = [dot + 2 * radius, 2 * dot + 2 * radius];
  return (
    <svg aria-hidden="true" width={w * 4.6} height={h * 4.6} viewBox={`0 0 ${w} ${h}`}>
      {GRID.map((n) => (
        <circle key={n} cx={radius + (n > 3 ? dot : 0)} cy={radius + ((n - 1) % 3) * dot} r={radius} fill={has(dots, n) ? "#C9202F" : "#C9D5E0"} />
      ))}
    </svg>
  );
}

export function Letters({ lang, t: all }: { lang: Lang; t: LearnText }) {
  const t = all.letters;
  const print = createText[lang].print;
  const letters = LETTERS[lang];
  const [picked, setPicked] = useState("a");
  const [material, setMaterial] = useState<Material>("lentil");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  // "ñ" is not in the English alphabet.
  const letter = letters.includes(picked) ? picked : "a";
  const job = useCallback(async () => [await translate(LETTERS[lang].join(" "), lang)], [lang]);
  const { cells, failed, retry } = useBraille(job);
  const cell: Cell | undefined = cells?.[0].find(({ ch }) => ch === letter);
  const dots = cell?.dots ?? 0;
  const name = fill(t.letter, { n: letter });

  async function save(size: Size | "giant") {
    if (!cell) return;
    setBusy(true);
    setStatus(print.making);
    try {
      const { makeGiantPdf, makePdf } = await import("@/lib/pdf");
      let bytes: Uint8Array;
      if (size === "giant") {
        bytes = await makeGiantPdf(cell, { title: `${name}. ${t.giant}`, how: t.giantHow, ruler: print.ruler });
      } else {
        // The letter over and over with a space in between, as wide as a line of a story.
        const row = Array.from({ length: Math.ceil(capacity("punch", size).cells / 2) }, () => [cell, { dots: 0, ch: "" }]).flat();
        bytes = await makePdf(Array.from({ length: ROWS }, () => row), "punch", size, name, print);
      }
      // Accents matter in a file name here: "a" and "á" are different letters.
      const accent = fileName(letter) === letter ? "" : letter === "ñ" ? "-enie" : letter === "ü" ? "-dieresis" : "-tilde";
      download(bytes, `braulio-${fileName(name)}${accent}-${fileName(size === "giant" ? t.giant : all[size])}.pdf`);
      setStatus(`${print.ready}: ${name}. ${print.scale}`);
    } catch (error) {
      console.error(error);
      setStatus(print.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="letters">
      <div className="screen two">
        <div className="intro letters-intro">
          <h1>{t.title}</h1>
          <p>{t.text}</p>
        </div>
        <div className="stack giant-side">
          <div className="giant">
            <div className="cell" role="img" aria-label={`${fill(t.cell, { n: letter })}. ${cell ? dotNames(dots, lang, all) : ""}`}>
              {GRID.map((n) => has(dots, n) ? <Art key={n} markup={materials[material]} /> : <i key={n}>{n}</i>)}
            </div>
            <div className="glyph" aria-live="polite">
              <strong>{letter}</strong>
              <span>{cell ? dotNames(dots, lang, all) : failed ? "" : all.loading}</span>
            </div>
          </div>
        </div>
        <div className="stack letters-pick">
          {failed && <div className="note stack" role="alert"><p>{all.error}</p><button type="button" className="btn soft" onClick={retry}>{all.retry}</button></div>}
          <div className="materials" role="group" aria-label={t.material}>
            {(Object.keys(materials) as Material[]).map((key) => (
              <button key={key} type="button" aria-pressed={key === material} onClick={() => setMaterial(key)}>{t.materials[key]}</button>
            ))}
          </div>
          <div className="keys" role="group" aria-label={t.alphabet}>
            {letters.map((key) => (
              <button key={key} type="button" aria-label={fill(t.letter, { n: key })} aria-pressed={key === letter} onClick={() => { setPicked(key); setStatus(""); }}>{key}</button>
            ))}
          </div>
          <Listen text={letter} lang={lang} label={all.listen} />
          <div className="hint"><h2>{t.frontTitle}</h2><p>{t.frontText}</p></div>
        </div>
      </div>

      <section className="card roomy scale">
        <h2>{t.sizesTitle}</h2>
        <p>{fill(t.sizesText, { n: letter })}</p>
        <ul>
          {(["giant", "jumbo", "real"] as const).map((size) => {
            const label = size === "giant" ? t.giant : all[size];
            return (
              <li key={size}>
                <div className="sample"><Sample dots={dots} size={size} /></div>
                <div>
                  <h3>{label}</h3>
                  <p>{t[`${size}Text`]}</p>
                </div>
                <button type="button" className={`btn ${size === "giant" ? "red" : "blue"}`} aria-label={`${t.print}: ${name}, ${label}`} disabled={busy || !cell} onClick={() => save(size)}>{t.print}</button>
              </li>
            );
          })}
        </ul>
        <p role="status">{status}</p>
      </section>
    </div>
  );
}
