import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const INVITE_COOKIE = "braulio-invite";

/** The cookie stores a digest of the code, so changing the code closes every session. */
function digest(code: string) {
  return createHmac("sha256", code).update("braulio-invite-v1").digest("hex");
}

function same(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Returns the cookie value for a correct code, or null. Without a configured code nothing opens. */
export function checkCode(input: string) {
  const code = process.env.BRAULIO_INVITE_CODE;
  if (!code || !same(digest(input), digest(code))) return null;
  return digest(code);
}

export async function isUnlocked() {
  const code = process.env.BRAULIO_INVITE_CODE;
  const token = (await cookies()).get(INVITE_COOKIE)?.value;
  return Boolean(code && token && same(token, digest(code)));
}

export const locked = () => Response.json({ error: "locked" }, { status: 401 });
