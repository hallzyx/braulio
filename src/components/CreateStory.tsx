"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { micOff, voice, walk } from "@/art/drawings";
import { door } from "@/art/scenes";
import type { Lang } from "@/i18n";
import type { CreateText } from "@/i18n-create";
import { readStory, saveStory, STORY_HASH } from "@/lib/saved";
import { LIMITS, type Length, type Story, type Understanding } from "@/lib/story";
import { toWav } from "@/lib/wav";
import { Art } from "./Art";
import { Icon, MicIcon } from "./Icon";
import { PrintSheets } from "./PrintSheets";
import { StoryBook } from "./StoryBook";

type Step = "start" | "recording" | "denied" | "text" | "review" | "question" | "story";
type ErrorKey = keyof CreateText["errors"];

const MAX_SECONDS = 90;

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

class Refused extends Error {
  constructor(readonly status: number) {
    super(String(status));
  }
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Refused(res.status);
  return res.json();
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

const errorFor = (e: unknown): ErrorKey =>
  e instanceof Refused && e.status === 429 ? "slow" : e instanceof Refused && e.status === 400 ? "input" : "service";

export function CreateStory({ lang, t }: { lang: Lang; t: CreateText }) {
  const [step, setStep] = useState<Step>("start");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [name, setName] = useState("");
  const [account, setAccount] = useState("");
  const [details, setDetails] = useState<string[]>([]);
  const [proposal, setProposal] = useState("");
  const [question, setQuestion] = useState<Understanding["question"]>(null);
  const [extra, setExtra] = useState("");
  const [length, setLength] = useState<Length>("short");
  const [story, setStory] = useState<Story | null>(null);
  const [seconds, setSeconds] = useState(0);
  /** The action waiting for an invite code; non-null shows the gate. */
  const [pending, setPending] = useState<(() => void) | null>(null);
  const [code, setCode] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const discard = useRef(false);

  useEffect(() => {
    if (step !== "recording") return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [step]);

  useEffect(() => {
    if (seconds >= MAX_SECONDS && recorder.current?.state === "recording") recorder.current.stop();
  }, [seconds]);

  // Each step is a new screen, so it starts at the top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [step, busy]);

  // Coming back from the reading guide shows the story again instead of losing it.
  useEffect(() => {
    if (location.hash !== STORY_HASH) return;
    const saved = readStory();
    if (saved?.lang !== lang) return;
    queueMicrotask(() => {
      setName(saved.name);
      setDetails(saved.details);
      setProposal(saved.proposal);
      setLength(saved.length);
      setStory(saved.story);
      setStep("story");
    });
  }, [lang]);

  // Leaving the page must release the microphone.
  useEffect(() => () => {
    discard.current = true;
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  /** Asks for the invite code before running an action that costs money. */
  async function guarded(action: () => void) {
    setError(null);
    try {
      const { unlocked } = await call<{ unlocked: boolean }>("/api/invite", {});
      if (unlocked) action();
      else setPending(() => action);
    } catch {
      setError("service");
    }
  }

  async function run(label: string, action: () => Promise<void>) {
    setBusy(label);
    setError(null);
    try {
      await action();
    } catch (e) {
      if (e instanceof Refused && e.status === 401) setPending(() => () => void run(label, action));
      else setError(errorFor(e));
    } finally {
      setBusy("");
    }
  }

  async function unlock(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      await call("/api/invite", json({ code }));
      const action = pending;
      setPending(null);
      setCode("");
      action?.();
    } catch (e) {
      setError(e instanceof Refused && e.status === 403 ? "code" : errorFor(e));
    }
  }

  async function record() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      // A refused permission can be fixed by the parent; a missing microphone cannot.
      if (e instanceof DOMException && e.name === "NotAllowedError") setStep("denied");
      else {
        setError("mic");
        setStep("text");
      }
      return;
    }
    const media = new MediaRecorder(stream);
    const chunks: Blob[] = [];
    discard.current = false;
    media.ondataavailable = (e) => chunks.push(e.data);
    media.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      if (discard.current) return;
      setStep("text");
      void run(t.transcribing, async () => {
        const wav = await toWav(new Blob(chunks, { type: media.mimeType }));
        const { text } = await call<{ text: string }>(`/api/transcribe?lang=${lang}`, {
          method: "POST",
          headers: { "content-type": "audio/wav" },
          body: wav,
        });
        if (text) setAccount((previous) => [previous, text].filter(Boolean).join(" ").slice(0, LIMITS.account));
        else setError("silence");
      });
    };
    recorder.current = media;
    setSeconds(0);
    setStep("recording");
    media.start();
  }

  function understand(said: string) {
    void run(t.thinking, async () => {
      const result = await call<Understanding>("/api/understand", json({ lang, childName: name, account: said }));
      setDetails(result.details);
      setProposal(result.proposal);
      setQuestion(result.question);
      setStep(result.question ? "question" : "review");
    });
  }

  function write() {
    void run(t.writing, async () => {
      const facts = [...details, extra].map((d) => d.trim()).filter(Boolean);
      const written = await call<Story>("/api/story", json({ lang, length, details: facts }));
      setStory(written);
      saveStory({ lang, story: written, name, details: facts, proposal, length });
      history.replaceState(null, "", STORY_HASH);
      setStep("story");
    });
  }

  function answer(option: string) {
    setDetails([...details, `${question?.ask} ${option}`.slice(0, LIMITS.detail)]);
    setStep("review");
  }

  function restart() {
    setAccount("");
    setDetails([]);
    setExtra("");
    setStory(null);
    saveStory(null);
    history.replaceState(null, "", location.pathname);
    setError(null);
    setStep("start");
  }

  const talk = () => void guarded(() => void record());
  const type = () => { setError(null); setStep("text"); };
  const alert = error && <p className="note" role="alert">{t.errors[error]}</p>;
  const nameField = (
    <label className="field">
      {t.nameLabel}
      <input value={name} maxLength={LIMITS.name} autoComplete="off" onChange={(e) => setName(e.target.value)} />
    </label>
  );

  if (pending) {
    return (
      <div className="screen two">
        <Art className="side wide" markup={door.art} />
        <form className="card roomy stack" onSubmit={unlock}>
          <div className="intro">
            <h1>{t.gateTitle}</h1>
            <p>{t.gateText}</p>
          </div>
          <label className="field">
            {t.gateLabel}
            <input type="password" autoComplete="off" autoFocus required maxLength={100} value={code} onChange={(e) => setCode(e.target.value)} />
          </label>
          {alert}
          <div className="pair">
            <button className="btn red" type="submit">{t.gateButton}</button>
            <button className="btn soft" type="button" onClick={() => { setPending(null); setError(null); }}>{t.cancel}</button>
          </div>
        </form>
      </div>
    );
  }

  if (busy) {
    return (
      <div className="screen two waiting" role="status">
        <Art className="side" markup={walk} />
        <div className="stack">
          <h1>{busy}</h1>
          <span className="blocks" aria-hidden="true"><i /><i /><i /></span>
          <p>{t.waitNote}</p>
        </div>
      </div>
    );
  }

  if (step === "start") {
    return (
      <div className="screen start">
        <h1>{t.title}</h1>
        <div className="talk">
          <button type="button" className="mic big" aria-label={t.micLabel} onClick={talk}><MicIcon /></button>
          <h2>{t.tap}</h2>
          <p>{t.hint}</p>
        </div>
        <div className="stack">
          {alert}
          {nameField}
          <div className="field" role="group" aria-label={t.topicsLabel}>
            {t.topicsLabel}
            <div className="chips">
              {t.topics.map((topic) => (
                <button key={topic} type="button" className="btn gold" onClick={() => { setAccount(topic); void guarded(() => understand(topic)); }}>
                  {topic}
                </button>
              ))}
            </div>
          </div>
          {/* Wide screens have room to type right here; phones open the text screen. */}
          <form className="stack wide" onSubmit={(e) => { e.preventDefault(); void guarded(() => understand(account)); }}>
            <label className="field">
              {t.writeHere}
              <textarea rows={4} required maxLength={LIMITS.account} value={account} onChange={(e) => setAccount(e.target.value)} />
            </label>
            <button className="btn blue" type="submit">{t.next}</button>
          </form>
          <button type="button" className="btn soft narrow" onClick={type}><Icon name="pencil" />{t.write}</button>
          <Link className="quiet" href="/"><Icon name="left" />{t.back}</Link>
        </div>
      </div>
    );
  }

  if (step === "recording") {
    return (
      <div className="screen two">
        <div className="stack">
          <h1>{t.listening}</h1>
          <Art className="side" markup={voice} />
        </div>
        <div className="stack">
          <div className="card roomy told">
            <p className="clock"><span role="timer">{clock(seconds)}</span> <small>/ {clock(MAX_SECONDS)}</small></p>
            <progress max={MAX_SECONDS} value={seconds} aria-hidden="true" />
            <p>{t.listeningHint}</p>
          </div>
          <div className="talk finish">
            <button type="button" className="mic big stop" aria-label={t.stop} onClick={() => recorder.current?.stop()}><span /></button>
            <div className="stack">
              <h2>{t.stop}</h2>
              <button type="button" className="btn soft" onClick={() => { discard.current = true; recorder.current?.stop(); setStep("start"); }}>{t.cancel}</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (step === "denied") {
    return (
      <div className="screen two">
        <Art className="side small" markup={micOff} />
        <div className="stack">
          <div className="intro">
            <h1>{t.deniedTitle}</h1>
            <p>{t.deniedText}</p>
          </div>
          <ol className="card roomy numbered">
            {t.deniedSteps.map((line, i) => <li key={line}><span aria-hidden="true">{i + 1}</span>{line}</li>)}
          </ol>
          {alert}
          <div className="pair">
            <button type="button" className="btn red" onClick={talk}>{t.deniedRetry}</button>
            <button type="button" className="btn soft" onClick={type}><Icon name="pencil" />{t.write}</button>
          </div>
        </div>
      </div>
    );
  }

  if (step === "text") {
    return (
      <div className="screen two top">
        <form className="stack" onSubmit={(e) => { e.preventDefault(); void guarded(() => understand(account)); }}>
          <h1>{t.textTitle}</h1>
          <label className="field">
            {t.textLabel}
            <textarea rows={7} required maxLength={LIMITS.account} value={account} onChange={(e) => setAccount(e.target.value)} />
          </label>
          {nameField}
          {alert}
          <div className="pair">
            <button className="btn red" type="submit">{t.next}</button>
            <button type="button" className="btn soft" onClick={talk}><MicIcon size={34} />{t.talkInstead}</button>
          </div>
          <button type="button" className="quiet" onClick={restart}><Icon name="left" />{t.back}</button>
        </form>
        <aside className="card roomy tips">
          <h2>{t.tipsTitle}</h2>
          <dl>
            {t.tips.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
          </dl>
        </aside>
      </div>
    );
  }

  if (step === "question" && question) {
    return (
      <div className="screen stack">
        <div className="intro">
          <h1>{t.doubt}</h1>
          <p>{t.doubtNote}</p>
        </div>
        <div className="said">
          <div className="card roomy"><p>{t.firstSaid}</p><p className="quote">“{question.first}”</p></div>
          <div className="card roomy"><p>{t.thenSaid}</p><p className="quote">“{question.second}”</p></div>
        </div>
        <h2 className="ask">{question.ask}</h2>
        <div className="options">
          {question.options.map((option) => (
            <button key={option} type="button" className="btn gold" onClick={() => answer(option)}>{option}</button>
          ))}
        </div>
      </div>
    );
  }

  if (step === "review") {
    return (
      <form className="screen two top" onSubmit={(e) => { e.preventDefault(); write(); }}>
        <div className="stack">
          <div className="intro">
            <h1>{t.understood}</h1>
            <p>{t.understoodHint}</p>
          </div>
          <div className="card details">
            {details.map((detail, i) => (
              <div className="row" key={i}>
                <textarea rows={Math.ceil((detail.length + 1) / 26)} aria-label={`${t.detailLabel} ${i + 1}`} value={detail} maxLength={LIMITS.detail} onChange={(e) => setDetails(details.map((d, j) => (j === i ? e.target.value : d)))} />
                <button type="button" className="btn soft square" aria-label={`${t.remove}: ${detail}`} onClick={() => setDetails(details.filter((_, j) => j !== i))}><Icon name="close" /></button>
              </div>
            ))}
            <div className="row">
              <input aria-label={t.addPlaceholder} placeholder={t.addPlaceholder} value={extra} maxLength={LIMITS.detail} onChange={(e) => setExtra(e.target.value)} />
              <button type="button" className="btn gold square" aria-label={t.add} disabled={details.length >= LIMITS.details - 1} onClick={() => { if (extra.trim()) { setDetails([...details, extra.trim()]); setExtra(""); } }}><Icon name="plus" /></button>
            </div>
          </div>
        </div>
        <section className="proposal">
          <h2>{proposal}</h2>
          <div className="choices" role="group" aria-label={t.lengthLabel}>
            {(["short", "long"] as const).map((size) => (
              <button key={size} type="button" aria-pressed={length === size} onClick={() => setLength(size)}>
                <strong>{t[size]}</strong>
                {size === "short" ? t.shortHint : t.longHint}
              </button>
            ))}
          </div>
          {alert}
          <button className="btn red" type="submit" disabled={details.length === 0 && !extra.trim()}>{t.make}</button>
        </section>
        <button type="button" className="btn soft retell" onClick={restart}><MicIcon size={34} />{t.again}</button>
      </form>
    );
  }

  if (!story) return null;

  return (
    <div className="screen stack">
      <StoryBook story={story} childName={name} t={t} />
      <PrintSheets story={story} lang={lang} t={t.print} />
      <section className="next-step">
        <div>
          <h2>{t.guideTitle}</h2>
          <p>{t.guideText}</p>
        </div>
        <Link className="btn blue" href="/leer">{t.guideButton}</Link>
      </section>
      <div className="after">
        <div className="pair">
          <button type="button" className="btn soft" onClick={() => setStep("review")}><Icon name="pencil" />{t.change}</button>
          <button type="button" className="btn red" onClick={restart}>{t.another}</button>
        </div>
      </div>
    </div>
  );
}
