import { isUnlocked, locked } from "@/lib/gate";
import { bad, failed, slowDown, tooMany } from "@/lib/limit";
import { transcribe } from "@/lib/openrouter";

// 90 seconds of 16 kHz mono 16-bit audio is about 2.9 MB; the platform caps bodies at 6 MB.
const MAX_BYTES = 3_200_000;

export async function POST(request: Request) {
  if (!(await isUnlocked())) return locked();
  if (tooMany(request, "voice", 20)) return slowDown();
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return bad();
  const wav = Buffer.from(await request.arrayBuffer());
  if (wav.length < 1000 || wav.length > MAX_BYTES || wav.toString("latin1", 0, 4) !== "RIFF") return bad();
  const lang = new URL(request.url).searchParams.get("lang") === "es" ? "es" : "en";
  try {
    return Response.json({ text: await transcribe(wav, lang) });
  } catch (error) {
    console.error(error);
    return failed();
  }
}
