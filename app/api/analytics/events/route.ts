import { NextRequest, NextResponse, userAgent } from "next/server";
import { z } from "zod";
import { sql } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { pageVisits } from "@/features/analytics/db/analytics-schema";
import { verifyPage } from "@/features/analytics/server/tokens";
import { isArticleViewRequest } from "@/features/articles/server/article-view-request";
const schema = z
  .object({
    token: z.string().max(2000),
    id: z.uuid(),
    device: z.enum(["desktop", "tablet", "mobile"]),
    activeMs: z.number().int().min(0).max(1800000),
  })
  .strict();
const headers = { "Cache-Control": "no-store" };
export async function POST(request: NextRequest) {
  if (!isArticleViewRequest(request))
    return new NextResponse(null, { status: 403, headers });
  if (userAgent(request).isBot)
    return new NextResponse(null, { status: 204, headers });
  if (Number(request.headers.get("content-length")) > 4096)
    return new NextResponse(null, { status: 413, headers });
  let payload;
  try {
    payload = schema.safeParse(await request.json());
  } catch {
    return new NextResponse(null, { status: 400, headers });
  }
  if (!payload.success) return new NextResponse(null, { status: 400, headers });
  const signed = verifyPage(payload.data.token);
  if (!signed) return new NextResponse(null, { status: 403, headers });
  const { id, device, activeMs } = payload.data;
  try {
    await db
      .insert(pageVisits)
      .values({ id, path: signed.path, device, activeMs: 0 })
      .onConflictDoUpdate({
        target: pageVisits.id,
        set: {
          activeMs: sql`greatest(${pageVisits.activeMs},least(${activeMs}, greatest(0,extract(epoch from (now()-${pageVisits.createdAt}))*1000+2000),1800000))::integer`,
        },
        setWhere: sql`${pageVisits.path}=${signed.path}`,
      });
    return new NextResponse(null, { status: 204, headers });
  } catch {
    return new NextResponse(null, { status: 503, headers });
  }
}
