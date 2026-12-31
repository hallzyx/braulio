"use client";

// The last story stays in this browser tab, for the reading guide and the kit. It is never sent anywhere.
import { useMemo, useSyncExternalStore } from "react";
import type { Lang } from "@/i18n";
import type { Length, Story } from "./story";

export type Saved = { lang: Lang; story: Story; name: string; details: string[]; proposal: string; length: Length };

const KEY = "braulio-story";
/** Marks the address of /crear while a story is on screen, so coming back shows it again. */
export const STORY_HASH = "#cuento";

// Storage can be blocked by the browser; the app works without it.
const read = () => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function saveStory(saved: Saved | null) {
  try {
    if (saved) sessionStorage.setItem(KEY, JSON.stringify(saved));
    else sessionStorage.removeItem(KEY);
  } catch {}
}

function parse(raw: string | null): Saved | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Saved;
    const texts = (list: unknown) => Array.isArray(list) && list.every((item) => typeof item === "string");
    const ok = (saved.lang === "es" || saved.lang === "en") && typeof saved.story?.title === "string" &&
      texts(saved.story.pages) && typeof saved.name === "string" && texts(saved.details);
    return ok ? saved : null;
  } catch {
    return null;
  }
}

export const readStory = () => parse(read());

const never = () => () => {};

/** `undefined` while the server HTML is on screen, then the story or null. */
export function useSavedStory(): Saved | null | undefined {
  const raw = useSyncExternalStore<string | null | undefined>(never, read, () => undefined);
  return useMemo(() => (raw === undefined ? undefined : parse(raw)), [raw]);
}
