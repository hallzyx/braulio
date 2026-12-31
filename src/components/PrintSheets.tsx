"use client";

import { useState } from "react";
import type { Lang } from "@/i18n";
import type { CreateText } from "@/i18n-create";
import { translate } from "@/lib/braille";
import type { Sheet, Size } from "@/lib/pdf";
import type { Story } from "@/lib/story";

const fileName = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function PrintSheets({ story, lang, t }: { story: Story; lang: Lang; t: CreateText["print"] }) {
  const [size, setSize] = useState<Size>("jumbo");
  const [busy, setBusy] = useState<Sheet | null>(null);
  const [status, setStatus] = useState("");

  async function download(sheet: Sheet) {
    setBusy(sheet);
    setStatus(t.making);
    try {
      // The PDF library is only fetched when a parent asks for a sheet.
      const { makePdf, paginate } = await import("@/lib/pdf");
      const paragraphs = [];
      for (const text of [story.title, ...story.pages]) paragraphs.push(await translate(text, lang));
      const count = paginate(paragraphs, sheet, size).length;
      const bytes = await makePdf(paragraphs, sheet, size, story.title, t);
      const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `braulio-${fileName(t[sheet])}-${fileName(story.title)}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setStatus(`${t.ready}: ${count === 1 ? t.oneSheet : t.sheets.replace("{n}", `${count}`)}. ${sheet === "punch" ? t.scale : ""}`);
    } catch (error) {
      console.error(error);
      setStatus(t.error);
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="print" aria-labelledby="print-title">
      <h2 id="print-title">{t.title}</h2>
      <div className="sizes" role="group" aria-label={t.size}>
        {(["jumbo", "real"] as const).map((option) => (
          <button key={option} type="button" className="btn soft" aria-pressed={size === option} onClick={() => { setSize(option); setStatus(""); }}>
            {t[option]}
          </button>
        ))}
      </div>
      <div className="sheets">
        <button type="button" className="btn red" disabled={busy !== null} onClick={() => download("punch")}>{t.punch}</button>
        <button type="button" className="btn blue" disabled={busy !== null} onClick={() => download("reading")}>{t.reading}</button>
      </div>
      <p role="status">{status}</p>
    </section>
  );
}
