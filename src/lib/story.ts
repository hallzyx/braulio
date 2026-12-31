import type { Lang } from "@/i18n";

export type Length = "short" | "long";
export type Question = { first: string; second: string; ask: string; options: string[] };
export type Understanding = { details: string[]; proposal: string; question: Question | null };
export type Story = { title: string; pages: string[] };

export const LIMITS = { account: 3000, name: 40, detail: 200, details: 20 };

export const language = (lang: Lang) => (lang === "es" ? "Spanish (Latin American)" : "English");
