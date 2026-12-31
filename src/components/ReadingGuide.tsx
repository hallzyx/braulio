"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { Lang } from "@/i18n";
import { fill, learnText, type LearnText } from "@/i18n-learn";
import { translateStory, type Cell } from "@/lib/braille";
import { dotNames, GRID, has } from "@/lib/dots";
import { paginate, SIZES, type Size } from "@/lib/layout";
import { STORY_HASH, useSavedStory } from "@/lib/saved";
import { Icon } from "./Icon";
import { Listen } from "./Listen";
import { useBraille } from "./useBraille";

type Line = { sheet: number; line: number; total: number; cells: Cell[] };

/** The lines a parent has in hand: the same breaks as the punched sheets, without the empty one under the title. */
const linesOf = (paragraphs: Cell[][], size: Size): Line[] =>
  paginate(paragraphs, "punch", size).flatMap((sheet, n) => {
    const full = sheet.filter((cells) => cells.length);
    return full.map((cells, i) => ({ sheet: n + 1, line: i + 1, total: full.length, cells }));
  });

function describe(cells: Cell[], at: number, lang: Lang, t: LearnText): { name: string; text: string; big: boolean } {
  const { dots, ch } = cells[at];
  if (!dots) return { name: t.read.space, text: t.read.spaceText, big: false };
  const names = dotNames(dots, lang, t);
  if (ch) {
    const mark = t.read.marks[ch];
    return { name: ch, text: mark ? `${mark}. ${names}.` : `${names}.`, big: true };
  }
  // A cell without a character announces the next one.
  const next = cells.slice(at + 1).find((cell) => cell.ch)?.ch ?? "";
  const kind = /\p{Lu}/u.test(next) ? "capital" : /\d/.test(next) ? "number" : "sign";
  return { name: t.read[kind], text: fill(t.read[`${kind}Text`], { dots: names }), big: false };
}

export function ReadingGuide({ lang, t: all }: { lang: Lang; t: LearnText }) {
  const t = all.read;
  const saved = useSavedStory();
  const story = saved?.story ?? t.sample;
  // A story keeps its own language, even if the page is read in the other one.
  const storyLang = saved?.lang ?? lang;
  const [size, setSize] = useState<Size>("jumbo");
  const [place, setPlace] = useState({ line: 0, at: 0 });
  const strip = useRef<HTMLDivElement>(null);

  const job = useCallback(() => translateStory(story, storyLang), [story, storyLang]);
  const { cells: paragraphs, failed, retry } = useBraille(saved === undefined ? null : job);
  const lines = useMemo(() => (paragraphs ? linesOf(paragraphs, size) : []), [paragraphs, size]);
  const line = lines[Math.min(place.line, lines.length - 1)];
  const at = line ? Math.min(place.at, line.cells.length - 1) : 0;
  const row = line ? lines.indexOf(line) : 0;

  // Keeps the current cell in the middle of a line wider than the screen.
  useEffect(() => {
    const box = strip.current;
    const cell = box?.children[at] as HTMLElement | undefined;
    if (box && cell) box.scrollTo({ left: cell.offsetLeft - (box.clientWidth - cell.offsetWidth) / 2 });
  }, [at, line]);

  const isFirst = row === 0 && at === 0;
  const isLast = row === lines.length - 1 && at === (line?.cells.length ?? 1) - 1;

  function move(by: 1 | -1) {
    if (!line || (by === 1 ? isLast : isFirst)) return;
    if (line.cells[at + by]) setPlace({ line: row, at: at + by });
    else setPlace({ line: row + by, at: by === 1 ? 0 : lines[row - 1].cells.length - 1 });
  }

  function onKeyDown(event: KeyboardEvent) {
    const by = ({ ArrowRight: 1, ArrowLeft: -1 } as const)[event.key as "ArrowRight" | "ArrowLeft"];
    if (!by) return;
    event.preventDefault();
    move(by);
    // Focus follows the finger, unless the move changes the line.
    (strip.current?.children[at + by] as HTMLElement | undefined)?.focus({ preventScroll: true });
  }

  const now = line && describe(line.cells, at, lang, all);
  const cell = line?.cells[at];
  const spoken = !now || !cell ? "" : cell.ch ? learnText[storyLang].read.marks[cell.ch] ?? cell.ch.toLowerCase() : `${now.name}. ${now.text}`;

  return (
    <div className="guide">
      <div className="intro">
        <h1>{t.title}</h1>
        <p>{t.text}</p>
      </div>

      {saved !== undefined && (
        <div className="reading-what">
          <p className="hint">
            {saved ? fill(t.storyNote, { title: saved.story.title }) : t.sampleNote}{" "}
            <Link href={saved ? `/crear${STORY_HASH}` : "/crear"}>{saved ? t.back : all.create}</Link>
          </p>
          <div className="field" role="group" aria-label={t.sizeLabel}>
            {t.sizeLabel}
            <div className="sizes">
              {SIZES.map((option) => (
                <button key={option} type="button" className="btn soft" aria-pressed={option === size} onClick={() => { setSize(option); setPlace({ line: 0, at: 0 }); }}>{all[option]}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {failed && <div className="note stack" role="alert"><p>{all.error}</p><button type="button" className="btn soft" onClick={retry}>{all.retry}</button></div>}
      {!line && !failed && <p className="card roomy" role="status">{all.loading}</p>}

      {line && now && cell && (
        <>
          <section className="card line">
            <div className="line-head">
              <button type="button" className="btn soft square" aria-label={t.previousLine} disabled={row === 0} onClick={() => setPlace({ line: row - 1, at: 0 })}><Icon name="left" /></button>
              <p aria-live="polite">{fill(t.place, { sheet: line.sheet, line: line.line, total: line.total })}</p>
              <button type="button" className="btn soft square" aria-label={t.nextLine} disabled={row === lines.length - 1} onClick={() => setPlace({ line: row + 1, at: 0 })}><Icon name="right" /></button>
            </div>
            <div className="strip" ref={strip} role="group" aria-label={t.strip} onKeyDown={onKeyDown}>
              {line.cells.map((one, i) => (
                <button key={i} type="button" tabIndex={i === at ? 0 : -1} aria-current={i === at ? "true" : undefined}
                  aria-label={describe(line.cells, i, lang, all).name} onClick={() => setPlace({ line: row, at: i })}>
                  <span className="mini">{GRID.map((n) => <i key={n} className={has(one.dots, n) ? "on" : undefined} />)}</span>
                  <b lang={storyLang}>{one.ch}</b>
                </button>
              ))}
            </div>
          </section>

          <div className="now">
            <div className="big-cell" aria-hidden="true">{GRID.map((n) => <i key={n} className={has(cell.dots, n) ? "on" : undefined} />)}</div>
            <div className="glyph" aria-live="polite">
              <strong className={now.big ? undefined : "word"} lang={now.big ? storyLang : undefined}>{now.name}</strong>
              <span>{now.text}</span>
            </div>
            <div className="stack">
              <div className="moves">
                <button type="button" className="btn soft" aria-disabled={isFirst} onClick={() => move(-1)}><Icon name="left" />{t.previous}</button>
                <button type="button" className="btn blue" aria-disabled={isLast} onClick={() => move(1)}>{t.next}<Icon name="right" /></button>
              </div>
              <Listen text={spoken} lang={cell.ch ? storyLang : lang} label={all.listen} />
              <div className="hint">
                <h2>{t.lostTitle}</h2>
                <p>{t.lostText}</p>
                <button type="button" className="btn soft" onClick={() => setPlace({ line: row, at: 0 })}><Icon name="again" />{t.lostButton}</button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
