import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { measurablePath } from "../lib/measurement";
const secret = () =>
  process.env.ANALYTICS_SECRET ||
  process.env.AD_MEASUREMENT_SECRET ||
  process.env.ADMIN_PASSWORD ||
  "";
export function signPage(path: string) {
  if (!secret() || !measurablePath(path)) return "";
  const payload = Buffer.from(
    JSON.stringify({ path, expires: Date.now() + 86400000 }),
  ).toString("base64url");
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
}
export function verifyPage(
  token: string,
): { path: string; expires: number } | null {
  try {
    if (!secret() || token.length > 2000) return null;
    const [payload, sig, ...extra] = token.split(".");
    if (extra.length || !sig) return null;
    const expected = createHmac("sha256", secret()).update(payload).digest(),
      actual = Buffer.from(sig, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(expected, actual))
      return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return typeof data.path === "string" &&
      measurablePath(data.path) &&
      data.expires > Date.now()
      ? data
      : null;
  } catch {
    return null;
  }
}
