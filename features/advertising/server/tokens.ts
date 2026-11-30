import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { AdSelection } from "../lib/model";
type Delivery = {
  campaignId: string;
  creativeId: string;
  mobileId: string | null;
  slot: string;
  version: number;
  expires: number;
};
const secret = () =>
  process.env.AD_MEASUREMENT_SECRET || process.env.ADMIN_PASSWORD || "";
export function signDelivery(ad: AdSelection, now: Date) {
  if (!secret()) return "";
  const data: Delivery = {
    campaignId: ad.campaign.id,
    creativeId: ad.desktop.id,
    mobileId: ad.mobile?.id || null,
    slot: ad.slot,
    version: ad.campaign.version,
    expires: Math.min(
      now.getTime() + 86400000,
      ad.campaign.data.endsAt ? Date.parse(ad.campaign.data.endsAt) : Infinity,
    ),
  };
  const payload = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${payload}.${createHmac("sha256", secret()).update(payload).digest("base64url")}`;
}
export function verifyDelivery(token: string): Delivery | null {
  try {
    if (!secret() || token.length > 2000) return null;
    const [payload, signature, ...extra] = token.split(".");
    if (extra.length || !signature) return null;
    const expected = createHmac("sha256", secret()).update(payload).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    return data.expires > Date.now() ? data : null;
  } catch {
    return null;
  }
}
