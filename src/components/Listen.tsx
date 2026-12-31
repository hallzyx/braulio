"use client";

import { useSyncExternalStore } from "react";
import type { Lang } from "@/i18n";
import { Icon } from "./Icon";

const watch = (changed: () => void) => {
  if (!("speechSynthesis" in window)) return () => {};
  speechSynthesis.addEventListener("voiceschanged", changed);
  return () => speechSynthesis.removeEventListener("voiceschanged", changed);
};
const voiceFor = (lang: Lang) => speechSynthesis.getVoices().find((voice) => voice.lang.toLowerCase().startsWith(lang));
/** Some phones never list their voices, so an empty list still gets the button. */
const canSpeak = (lang: Lang) =>
  "speechSynthesis" in window && "SpeechSynthesisUtterance" in window &&
  (speechSynthesis.getVoices().length === 0 || Boolean(voiceFor(lang)));

/** Says a text with the voice of the device. Hidden when the browser cannot. */
export function Listen({ text, lang, label }: { text: string; lang: Lang; label: string }) {
  const supported = useSyncExternalStore(watch, () => canSpeak(lang), () => false);
  if (!supported) return null;

  function speak() {
    const words = new SpeechSynthesisUtterance(text);
    const voice = voiceFor(lang);
    if (voice) words.voice = voice;
    words.lang = voice?.lang ?? (lang === "es" ? "es-ES" : "en-US");
    words.rate = 0.9;
    speechSynthesis.cancel();
    speechSynthesis.speak(words);
  }

  return <button type="button" className="btn gold" onClick={speak}><Icon name="sound" />{label}</button>;
}
