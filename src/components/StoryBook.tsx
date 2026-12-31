"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { heart, illustrate, type Scene } from "@/art/scenes";
import type { CreateText } from "@/i18n-create";
import type { Story } from "@/lib/story";
import { Art } from "./Art";
import { Icon } from "./Icon";

const Picture = ({ scene }: { scene: Scene }) => (
  <div className="picture" style={{ background: scene.sky }}>
    <Art markup={scene.art} />
  </div>
);

/**
 * The story as a book. The leaves sit in one scroll-snapping row, so a phone shows one page
 * at a time and a wide screen shows a spread, with every page always in the document.
 */
export function StoryBook({ story, childName, t }: { story: Story; childName: string; t: CreateText }) {
  const leaves = useRef<HTMLDivElement>(null);
  /** Where the last turn is heading, so quick taps add up while the row still moves. */
  const target = useRef(0);
  const [view, setView] = useState(0);
  const [views, setViews] = useState(1);
  const pictures = useMemo(() => illustrate(story.pages), [story]);
  const cover = useMemo(() => illustrate([`${story.title} ${story.pages.join(" ")}`])[0], [story]);

  function measure() {
    const row = leaves.current;
    if (!row?.clientWidth) return;
    setViews(Math.round(row.scrollWidth / row.clientWidth));
    const at = row.scrollLeft / row.clientWidth;
    setView(Math.round(at));
    if (Math.abs(at - Math.round(at)) < 0.01) target.current = Math.round(at);
  }

  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(leaves.current!);
    return () => observer.disconnect();
  }, []);

  function go(to: number) {
    const row = leaves.current;
    if (!row || to < 0 || to >= views) return;
    target.current = to;
    row.scrollTo({ left: to * row.clientWidth });
  }

  function onKeyDown(event: KeyboardEvent) {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    go(target.current + by);
  }

  const last = view === views - 1;

  return (
    <article className="reader" aria-label={story.title} onKeyDown={onKeyDown}>
      <div className="book">
        <div className="leaves" ref={leaves} role="group" aria-label={t.bookLabel} tabIndex={0} onScroll={measure}>
          <header className="leaf cover">
            <Picture scene={cover} />
            <h1>{story.title}</h1>
            {childName.trim() && <p>{t.storyFor} {childName.trim()}</p>}
          </header>
          {story.pages.map((page, i) => (
            <section className="leaf" key={i} aria-label={`${t.page} ${i + 1}`}>
              <Picture scene={pictures[i]} />
              <p className="read">{page}</p>
              <span className="folio" aria-hidden="true">{i + 1}</span>
            </section>
          ))}
          <footer className="leaf end">
            <Picture scene={heart} />
            <p>{t.theEnd}</p>
          </footer>
        </div>
      </div>
      <div className="turn">
        <button type="button" className="btn soft" aria-disabled={view === 0} onClick={() => go(target.current - 1)}>
          <Icon name="left" /> <span>{t.previousPage}</span>
        </button>
        <span className="dots" aria-hidden="true">
          {Array.from({ length: views }, (_, i) => <i key={i} className={i === view ? "on" : undefined} />)}
        </span>
        <button type="button" className="btn blue" onClick={() => go(last ? 0 : target.current + 1)}>
          <span>{last ? t.readAgain : t.nextPage}</span> <Icon name={last ? "again" : "right"} />
        </button>
      </div>
    </article>
  );
}
