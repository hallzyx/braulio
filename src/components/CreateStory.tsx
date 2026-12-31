"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Lang } from "@/i18n";
import type { CreateText } from "@/i18n-create";
import { LIMITS, type Length, type Story, type Understanding } from "@/lib/story";
import { toWav } from "@/lib/wav";

type Step = "start" | "recording" | "text" | "review" | "question" | "story";
type ErrorKey = keyof CreateText["errors"];

const MAX_SECONDS = 90;

const MicIcon = () => (
  <svg aria-hidden="true" width="120" height="120" viewBox="-46 -46 92 92" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
    <rect x="-14" y="-38" width="28" height="48" rx="14" fill="#fff" />
    <path d="M-26 -4C-26 14-14 23 0 23S26 14 26-4M0 23V38M-14 38H14" />
  </svg>
);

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
    } catch {
      setError("mic");
      setStep("text");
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
      setStory(await call<Story>("/api/story", json({ lang, length, details: facts })));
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
    setError(null);
    setStep("start");
  }

  const alert = error && <p className="note" role="alert">{t.errors[error]}</p>;

  if (pending) {
    return (
      <form className="card stack" onSubmit={unlock}>
        <h1>{t.gateTitle}</h1>
        <p>{t.gateText}</p>
        <label className="field">
          {t.gateLabel}
          <input type="password" autoComplete="off" autoFocus required maxLength={100} value={code} onChange={(e) => setCode(e.target.value)} />
        </label>
        {alert}
        <button className="btn red" type="submit">{t.gateButton}</button>
        <button className="btn soft" type="button" onClick={() => { setPending(null); setError(null); }}>{t.cancel}</button>
      </form>
    );
  }

  if (busy) {
    return (
      <div className="card stack waiting" role="status">
        <span className="spinner" aria-hidden="true" />
        <p>{busy}</p>
      </div>
    );
  }

  if (step === "start") {
    return (
      <div className="stack">
        <h1>{t.title}</h1>
        <div className="talk">
          <button type="button" className="mic big" aria-label={t.micLabel} onClick={() => void guarded(() => void record())}>
            <MicIcon />
          </button>
          <h2>{t.tap}</h2>
          <p>{t.hint}</p>
        </div>
        {alert}
        <label className="field">
          {t.nameLabel}
          <input value={name} maxLength={LIMITS.name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className="field">
          {t.topicsLabel}
          <div className="chips">
            {t.topics.map((topic) => (
              <button key={topic} type="button" className="btn gold" onClick={() => { setAccount(topic); void guarded(() => understand(topic)); }}>
                {topic}
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="btn soft" onClick={() => { setError(null); setStep("text"); }}>{t.write}</button>
        <Link className="btn soft" href="/">{t.back}</Link>
      </div>
    );
  }

  if (step === "recording") {
    return (
      <div className="stack">
        <h1>{t.listening}</h1>
        <p>{t.listeningHint}</p>
        <div className="talk">
          <p className="clock" role="timer">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}</p>
          <button type="button" className="mic big stop" aria-label={t.stop} onClick={() => recorder.current?.stop()}>
            <span />
          </button>
          <h2>{t.stop}</h2>
        </div>
        <button type="button" className="btn soft" onClick={() => { discard.current = true; recorder.current?.stop(); setStep("start"); }}>{t.cancel}</button>
      </div>
    );
  }

  if (step === "text") {
    return (
      <form className="stack" onSubmit={(e) => { e.preventDefault(); void guarded(() => understand(account)); }}>
        <h1>{t.textTitle}</h1>
        <label className="field">
          {t.textLabel}
          <textarea rows={7} required maxLength={LIMITS.account} value={account} onChange={(e) => setAccount(e.target.value)} />
        </label>
        {alert}
        <button className="btn red" type="submit">{t.next}</button>
        <button type="button" className="btn soft" onClick={() => void guarded(() => void record())}>{t.micLabel}</button>
        <button type="button" className="btn soft" onClick={restart}>{t.back}</button>
      </form>
    );
  }

  if (step === "question" && question) {
    return (
      <div className="stack">
        <h1>{t.doubt}</h1>
        <div className="card">
          <p>{t.firstSaid}</p>
          <p className="quote">“{question.first}”</p>
          <p>{t.thenSaid}</p>
          <p className="quote">“{question.second}”</p>
        </div>
        <h2>{question.ask}</h2>
        {question.options.map((option) => (
          <button key={option} type="button" className="btn soft" onClick={() => answer(option)}>{option}</button>
        ))}
        <p>{t.doubtNote}</p>
      </div>
    );
  }

  if (step === "review") {
    return (
      <form className="stack" onSubmit={(e) => { e.preventDefault(); write(); }}>
        <h1>{t.understood}</h1>
        <p>{t.understoodHint}</p>
        <div className="card">
          {details.map((detail, i) => (
            <div className="row" key={i}>
              <input aria-label={`${t.detailLabel} ${i + 1}`} value={detail} maxLength={LIMITS.detail} onChange={(e) => setDetails(details.map((d, j) => (j === i ? e.target.value : d)))} />
              <button type="button" className="btn soft square" aria-label={`${t.remove}: ${detail}`} onClick={() => setDetails(details.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <div className="row">
            <input aria-label={t.addPlaceholder} placeholder={t.addPlaceholder} value={extra} maxLength={LIMITS.detail} onChange={(e) => setExtra(e.target.value)} />
            <button type="button" className="btn gold square" aria-label={t.add} disabled={details.length >= LIMITS.details - 1} onClick={() => { if (extra.trim()) { setDetails([...details, extra.trim()]); setExtra(""); } }}>+</button>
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
        </section>
        {alert}
        <button className="btn red" type="submit" disabled={details.length === 0 && !extra.trim()}>{t.make}</button>
        <button type="button" className="btn soft" onClick={restart}>{t.again}</button>
      </form>
    );
  }

  return (
    <div className="stack">
      <h1>{story?.title}</h1>
      <ol className="pages">
        {story?.pages.map((page, i) => <li className="card" key={i}>{page}</li>)}
      </ol>
      <p>{t.storyNote}</p>
      {alert}
      <button type="button" className="btn blue" onClick={() => setStep("review")}>{t.back}</button>
      <button type="button" className="btn red" onClick={restart}>{t.another}</button>
    </div>
  );
}
