import Link from "next/link";
import { LangToggle } from "@/components/LangToggle";
import { getDictionary } from "@/lang";

export default async function Soon() {
  const { lang, t } = await getDictionary();
  return (
    <main className="band mint soon">
      <div className="wrap copy">
        <LangToggle lang={lang} label={t.switchLabel} />
        <h1>{t.soon.title}</h1>
        <p>{t.soon.text}</p>
        <Link className="btn blue" href="/">{t.soon.back}</Link>
      </div>
    </main>
  );
}
