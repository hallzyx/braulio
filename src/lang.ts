import { cookies, headers } from "next/headers";
import { dictionaries, LANG_COOKIE, resolveLang } from "./i18n";

export async function getDictionary() {
  const lang = resolveLang(
    (await cookies()).get(LANG_COOKIE)?.value,
    (await headers()).get("accept-language"),
  );
  return { lang, t: dictionaries[lang] };
}
