import Link from "next/link";
import type { ReactNode } from "react";
import { logo } from "@/art/drawings";
import type { Lang } from "@/i18n";
import type { LearnText } from "@/i18n-learn";
import { Art } from "./Art";
import { LangToggle } from "./LangToggle";

const LINKS = { kit: "/kit", letters: "/letras", create: "/crear", read: "/leer" } as const;

/** Header and section links around the kit, the letters and the reading guide. Phones get the links at the end. */
export function LearnShell({ lang, t, current, children }: { lang: Lang; t: LearnText; current: keyof typeof LINKS; children: ReactNode }) {
  const links = (place: string) => (
    <nav className={`sections ${place}`} aria-label={t.sections}>
      {(Object.keys(LINKS) as (keyof typeof LINKS)[]).map((key) => (
        <Link key={key} href={LINKS[key]} aria-current={key === current ? "page" : undefined}>{t.nav[key]}</Link>
      ))}
    </nav>
  );
  return (
    <div className="band mint create learn">
      <div className="stage">
        <header>
          <Link href="/" className="brand">
            <Art markup={logo} />
            Braulio
          </Link>
          {links("over")}
          <LangToggle lang={lang} label={t.switchLabel} />
        </header>
        <main>{children}</main>
        {links("under")}
      </div>
    </div>
  );
}
