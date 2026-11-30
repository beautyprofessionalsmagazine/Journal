import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import {
  adCampaigns,
  adEvents,
} from "@/features/advertising/db/advertising-schema";
import { verifyDelivery } from "@/features/advertising/server/tokens";
import {
  effectiveStatus,
  type Campaign,
} from "@/features/advertising/lib/model";
const schema = z
  .object({
    token: z.string().max(2000),
    pageView: z.uuid(),
    creativeId: z.uuid(),
    event: z.enum(["delivered", "viewable", "click", "play", "complete"]),
  })
  .strict();
export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (
    !origin ||
    new URL(origin).host !== request.headers.get("host") ||
    Number(request.headers.get("content-length")) > 4096
  )
    return new Response(null, { status: 403 });
  try {
    const body = schema.safeParse(await request.json());
    if (!body.success) return new Response(null, { status: 400 });
    const event = body.data;
    const delivery = verifyDelivery(event.token);
    if (
      !delivery ||
      ![delivery.creativeId, delivery.mobileId].includes(event.creativeId)
    )
      return new Response(null, { status: 403 });
    const [campaign] = await db
      .select()
      .from(adCampaigns)
      .where(eq(adCampaigns.id, delivery.campaignId));
    if (
      !campaign ||
      campaign.version !== delivery.version ||
      effectiveStatus(campaign as Campaign, new Date()) !== "live"
    )
      return new Response(null, { status: 204 });
    if (
      ["play", "complete"].includes(event.event) &&
      campaign.data.format !== "video"
    )
      return new Response(null, { status: 400 });
    await db
      .insert(adEvents)
      .values({
        pageView: event.pageView,
        campaignId: delivery.campaignId,
        creativeId: event.creativeId,
        slot: delivery.slot,
        event: event.event,
      })
      .onConflictDoNothing();
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 204 });
  }
}
