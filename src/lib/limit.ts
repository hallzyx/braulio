// Best effort only: the count lives in one server instance. The long invite code and
// the spending cap on the OpenRouter key are the real protection.
const hits = new Map<string, { count: number; reset: number }>();

export function tooMany(request: Request, bucket: string, max: number, windowMs = 10 * 60_000) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

export const slowDown = () => Response.json({ error: "slow" }, { status: 429 });
export const bad = () => Response.json({ error: "input" }, { status: 400 });
export const failed = () => Response.json({ error: "service" }, { status: 502 });
