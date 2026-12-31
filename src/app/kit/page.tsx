import type { Metadata } from "next";
import Link from "next/link";
import { flip, flipEn, punch } from "@/art/drawings";
import { cut, measure, stack, stackEn } from "@/art/kit";
import { Art } from "@/components/Art";
import { Kit } from "@/components/Kit";
import { LearnShell } from "@/components/LearnShell";
import { learnText } from "@/i18n-learn";
import { getDictionary } from "@/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getDictionary();
  return { title: learnText[lang].kit.metaTitle };
}

export default async function KitPage() {
  const { lang } = await getDictionary();
  const t = learnText[lang];
  const drawings = [measure, cut, lang === "en" ? stackEn : stack, punch, lang === "en" ? flipEn : flip];
  return (
    <LearnShell lang={lang} t={t} current="kit">
      <Kit lang={lang} t={t} />
      <section id="pasos" className="how">
        <div className="intro">
          <h2>{t.kit.guideTitle}</h2>
          <p>{t.kit.guideText}</p>
        </div>
        <ol className="how-steps">
          {t.kit.guide.map((step, i) => (
            <li key={step.title}>
              <div className="frame"><Art className="centered" markup={drawings[i]} label={step.art} /></div>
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
        <div className="tips-row">
          <div className="hint"><h3>{t.kit.whyTitle}</h3><p>{t.kit.whyText}</p></div>
          <div className="hint"><h3>{t.kit.tryTitle}</h3><p>{t.kit.tryText}</p></div>
        </div>
        <Link className="btn red" href="/crear">{t.create}</Link>
      </section>
    </LearnShell>
  );
}
