import type { Metadata } from "next";
import { Letters } from "@/components/Letters";
import { LearnShell } from "@/components/LearnShell";
import { learnText } from "@/i18n-learn";
import { getDictionary } from "@/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getDictionary();
  return { title: learnText[lang].letters.metaTitle };
}

export default async function Page() {
  const { lang } = await getDictionary();
  const t = learnText[lang];
  return (
    <LearnShell lang={lang} t={t} current="letters">
      <Letters lang={lang} t={t} />
    </LearnShell>
  );
}
