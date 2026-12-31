"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { scrap } from "@/art/kit";
import type { Lang } from "@/i18n";
import { fill, type LearnText } from "@/i18n-learn";
import { translateStory } from "@/lib/braille";
import { MAX_CM, parseCm, planCut, type CutStep } from "@/lib/cut";
import { capacity, paginate, roughSheets, SIZES, type Size } from "@/lib/layout";
import { useSavedStory } from "@/lib/saved";
import { Art } from "./Art";
import { Icon } from "./Icon";

/** Shortest and longest stories asked for in /api/story. */
const STORIES = {
  shortStory: [{ characters: 350, pages: 5 }, { characters: 450, pages: 6 }],
  longStory: [{ characters: 720, pages: 9 }, { characters: 880, pages: 11 }],
};

export function Kit({ lang, t: all }: { lang: Lang; t: LearnText }) {
  const t = all.kit;
  const [width, setWidth] = useState("50");
  const [height, setHeight] = useState("65");
  const saved = useSavedStory();
  /** Punched sheets the parent's own story takes, counted with its real braille. */
  const [needed, setNeeded] = useState<Record<Size, number> | null>(null);

  useEffect(() => {
    if (!saved) return;
    let current = true;
    translateStory(saved.story, saved.lang)
      .then((paragraphs) => {
        if (current) setNeeded({ jumbo: paginate(paragraphs, "punch", "jumbo").length, real: paginate(paragraphs, "punch", "real").length });
      })
      // The rest of the page does not depend on this figure.
      .catch(console.error);
    return () => { current = false; };
  }, [saved]);

  const number = (value: number) => {
    const text = String(Math.round(value * 10) / 10);
    return lang === "es" ? text.replace(".", ",") : text;
  };
  const cm = (mm: number) => number(mm / 10);
  const list = (marks: number[]) =>
    marks.length > 1 ? marks.slice(0, -1).map(cm).join(t.separator) + t.and + cm(marks.at(-1)!) : cm(marks[0]);
  const say = (step: CutStep) => {
    if ("marks" in step) return fill(t.steps[step.kind][step.where], { n: list(step.marks) });
    if ("at" in step) return fill(t.steps[step.kind], { n: cm(step.at) });
    return t.steps[step.kind];
  };
  const range = (key: keyof typeof STORIES, size: Size) => {
    // Capitals and signs take extra cells, so the longest gets a fifth more.
    const [least, most] = STORIES[key].map(({ characters, pages }, i) => roughSheets(characters * (i ? 1.2 : 1), pages, size));
    return least === most ? fill(t.about, { n: sheets(most) }) : fill(t.between, { from: least, to: sheets(most) });
  };
  const sheets = (n: number) => `${n} ${n === 1 ? t.unit : t.units}`;

  const field = (id: string, label: string, value: string, set: (text: string) => void) => {
    const by = (change: number) => () => set(number(Math.min(MAX_CM, Math.max(1, (parseCm(value) ?? 0) + change))));
    return (
      <div className="field">
        <label htmlFor={id}>{label}</label>
        <div className="measure">
          <button type="button" className="btn gold square" aria-label={`${label}: ${t.less}`} onClick={by(-1)}><Icon name="minus" /></button>
          <span>
            <input id={id} inputMode="decimal" autoComplete="off" maxLength={6} value={value} onChange={(e) => set(e.target.value)} />
            <b aria-hidden="true">cm</b>
          </span>
          <button type="button" className="btn gold square" aria-label={`${label}: ${t.more}`} onClick={by(1)}><Icon name="plus" /></button>
        </div>
      </div>
    );
  };

  const [w, h] = [parseCm(width), parseCm(height)];
  const tooBig = (w ?? 0) > MAX_CM || (h ?? 0) > MAX_CM;
  const plan = w && h && !tooBig ? planCut(w, h) : null;
  const problem = tooBig ? "big" : !plan ? "missing" : plan.count === 0 ? "small" : null;

  return (
    <>
      <div className="screen two top kit-measure">
        <div className="stack">
          <div className="intro">
            <h1>{t.title}</h1>
            <p>{t.text}</p>
          </div>
          <div className="pair">
            {field("width", t.width, width, setWidth)}
            {field("height", t.height, height, setHeight)}
          </div>
        </div>
        <div className="stack result">
          <p className="count" role="status">
            {plan && !problem && <><strong>{plan.count}</strong> {plan.count === 1 ? t.sheet : t.sheets}</>}
          </p>
          {plan && !problem && w && h && (
            <div className="plan" style={{ maxWidth: Math.round(440 * Math.min(1, w / h)) + 84 }}>
              <span>{fill(t.wide, { n: number(w) })}</span>
              <svg role="img" aria-label={fill(t.plan, { w: number(w), h: number(h), n: plan.count })} viewBox={`0 0 ${w * 10} ${h * 10}`}>
                <rect width={w * 10} height={h * 10} fill="#FFB52E" />
                {plan.sheets.map((sheet, i) => (
                  <g key={i}>
                    <rect x={sheet.x} y={sheet.y} width={sheet.w} height={sheet.h} fill="#fff" stroke="#C9202F" strokeWidth="2" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
                    <text x={sheet.x + sheet.w / 2} y={sheet.y + sheet.h / 2} fontSize="64" textAnchor="middle" dominantBaseline="central">A4</text>
                  </g>
                ))}
              </svg>
              <span>{fill(t.tall, { n: number(h) })}</span>
            </div>
          )}
          {problem === "small" && <Art className="side" markup={scrap.replace('role="img" aria-label="__LABEL__"', 'aria-hidden="true"')} />}
          <div role="status">
            {problem && <div className="hint"><h2>{t[`${problem}Title`]}</h2><p>{t[`${problem}Text`]}</p></div>}
          </div>
          {problem === "small" && <Link className="btn blue" href="/letras">{t.practice}</Link>}
        </div>
        {plan && !problem && (
          <div className="stack">
            <div className="card roomy">
              <h2>{t.whereTitle}</h2>
              <ol className="numbered cuts">
                {plan.steps.map((step, i) => <li key={i}><span aria-hidden="true">{i + 1}</span>{say(step)}</li>)}
              </ol>
            </div>
            <a className="btn blue" href="#pasos">{t.next}</a>
          </div>
        )}
      </div>

      <section className="fit">
        <div className="intro">
          <h2>{t.fitTitle}</h2>
          <p>{t.fitText}</p>
        </div>
        <div className="fit-sizes">
          {SIZES.map((size) => (
            <div className="card roomy" key={size}>
              <h3>{all[size]}</h3>
              <p>{fill(t.perSheet, capacity("punch", size))}</p>
              <dl>
                {(["shortStory", "longStory"] as const).map((key) => (
                  <div key={key}><dt>{t[key]}</dt><dd>{range(key, size)}</dd></div>
                ))}
                {saved && needed && <div className="own"><dt>{t.yourStory}</dt><dd>{sheets(needed[size])}</dd></div>}
              </dl>
              {saved && needed && plan && plan.count > 0 && (
                <p className="verdict">
                  {plan.count >= needed[size]
                    ? fill(t.enough, { title: saved.story.title })
                    : fill(t.short, { title: saved.story.title, n: needed[size] - plan.count })}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
