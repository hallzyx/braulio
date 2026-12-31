"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, type Lang } from "@/i18n";

function saveLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}

export function LangToggle({ lang, label }: { lang: Lang; label: string }) {
  const router = useRouter();

  function choose(next: Lang) {
    if (next === lang) return;
    saveLang(next);
    router.refresh();
  }

  return (
    <div className="lang" role="group" aria-label={label}>
      {(["es", "en"] as const).map((code) => (
        <button key={code} type="button" lang={code} aria-pressed={code === lang} onClick={() => choose(code)}>
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
