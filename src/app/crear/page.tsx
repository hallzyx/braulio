import type { Metadata } from "next";
import Link from "next/link";
import { logo } from "@/art/drawings";
import { Art } from "@/components/Art";
import { CreateStory } from "@/components/CreateStory";
import { LangToggle } from "@/components/LangToggle";
import { createText } from "@/i18n-create";
import { getDictionary } from "@/lang";

export async function generateMetadata(): Promise<Metadata> {
  const { lang } = await getDictionary();
  return { title: createText[lang].metaTitle };
}

export default async function Create() {
  const { lang } = await getDictionary();
  const t = createText[lang];
  return (
    <main className="band mint create">
      <div className="column">
        <header>
          <Link href="/" className="brand">
            <Art markup={logo} />
            Braulio
          </Link>
          <LangToggle lang={lang} label={t.switchLabel} />
        </header>
        {/* Switching language starts over, so a story never mixes both. */}
        <CreateStory key={lang} lang={lang} t={t} />
      </div>
    </main>
  );
}
