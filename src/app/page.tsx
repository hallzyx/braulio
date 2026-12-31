import Link from "next/link";
import * as art from "@/art/drawings";
import { Art } from "@/components/Art";
import { LangToggle } from "@/components/LangToggle";
import { getDictionary } from "@/lang";

const stepArt = ["voice", "list", "punch", "flip"] as const;
const kitItems = ["card", "pen", "cloth", "ruler"] as const;

export default async function Home() {
  const { lang, t } = await getDictionary();
  // The drawings that spell a word follow the page language.
  const drawing = lang === "en" ? { ...art, hero: art.heroEn, braille: art.brailleEn, flip: art.flipEn } : art;
  const brand = (
    <Link href="/" className="brand">
      <Art markup={art.logo} />
      Braulio
    </Link>
  );

  return (
    <>
      <header className="band mint top">
        <div className="wrap">
          <nav>
            {brand}
            <div className="links">
              <a className="anchor" href="#como">{t.nav.how}</a>
              <a className="anchor" href="#kit">{t.nav.kit}</a>
              <a className="anchor" href="#voz">{t.nav.voice}</a>
              <LangToggle lang={lang} label={t.switchLabel} />
              <Link className="btn ink small nav-cta" href="/pronto">{t.nav.create}</Link>
            </div>
          </nav>
        </div>
      </header>

      <main>
        <section className="band mint hero">
          <div className="wrap split">
            <div className="copy">
              <h1>{t.hero.title}</h1>
              <p>{t.hero.text}</p>
              <div className="actions">
                <Link className="btn red" href="/pronto">{t.nav.create}</Link>
                <a className="btn soft" href="#como">{t.hero.how}</a>
              </div>
            </div>
            <Art className="hero-art" markup={drawing.hero} label={t.art.hero} />
          </div>
        </section>

        <section className="band white">
          <div className="wrap split">
            <div className="copy">
              <h2>{t.why.title}</h2>
              <p>{t.why.p1}</p>
              <p>{t.why.p2}</p>
            </div>
            <Art className="centered" markup={drawing.braille} label={t.art.braille} />
          </div>
        </section>

        <section id="como" className="band yellow">
          <div className="wrap">
            <h2>{t.steps.title}</h2>
            <ol className="steps">
              {t.steps.items.map((step, i) => (
                <li key={step.title}>
                  <div className="frame">
                    <Art className="centered" markup={drawing[stepArt[i]]} label={t.art[stepArt[i]]} />
                  </div>
                  <div className="step">
                    <span aria-hidden="true">{i + 1}</span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.text}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="kit" className="band mint">
          <div className="wrap">
            <div className="split">
              <div className="copy">
                <h2>{t.kit.title}</h2>
                <p>{t.kit.text}</p>
                <Link className="btn blue" href="/pronto">{t.kit.cta}</Link>
              </div>
              <Art className="centered" markup={art.sheets} label={t.art.sheets} />
            </div>
            <ul className="kit">
              {kitItems.map((item) => (
                <li key={item}>
                  <Art markup={art[item]} />
                  {t.kit.items[item]}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="voz" className="band red-band">
          <div className="wrap split">
            <div className="copy">
              <div className="mic" aria-hidden="true">
                <Art markup={art.mic} />
              </div>
              <h2>{t.voice.title}</h2>
              <p>{t.voice.p1}</p>
              <p>{t.voice.p2}</p>
            </div>
            <div className="chat">
              <strong>{t.voice.example}</strong>
              <blockquote>{t.voice.said}</blockquote>
              <p>{t.voice.reply}</p>
            </div>
          </div>
        </section>

        <section className="band white">
          <div className="wrap split">
            <div className="copy">
              <h2>{t.letters.title}</h2>
              <p>{t.letters.text}</p>
              <Link className="btn blue" href="/pronto">{t.letters.cta}</Link>
            </div>
            <div className="seeds">
              <Art markup={art.seedA} />
              <Art markup={art.seedB} />
              <Art markup={art.seedC} />
            </div>
          </div>
        </section>
      </main>

      <footer className="band dark">
        <div className="wrap">
          <h2>{t.end.title}</h2>
          <p>{t.end.text}</p>
          <Link className="btn red" href="/pronto">{t.nav.create}</Link>
          <div className="foot">
            {brand}
            <div className="links">
              <Link href="/pronto">{t.end.kit}</Link>
              <Link href="/pronto">{t.end.letters}</Link>
              <Link href="/pronto">{t.end.read}</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
