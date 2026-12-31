import type { Metadata } from "next";
import { ReadingGuide } from "@/components/ReadingGuide";
import { LearnShell } from "@/components/LearnShell";
import { learnText } from "@/i18n-learn";
import { getDictionary } from "@/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getDictionary();
  return { title: learnText[lang].read.metaTitle };
}

export default async function Page() {
  const { lang } = await getDictionary();
  const t = learnText[lang];
  return (
    <LearnShell lang={lang} t={t} current="read">
      <ReadingGuide lang={lang} t={t} />
    </LearnShell>
  );
}
