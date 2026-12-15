import { liveRotation } from "@/features/advertising/server/queries";

export async function GET() {
  const headers = { "Cache-Control": "no-store" };
  try {
    const turn = await liveRotation();
    return Response.json({ ...turn, serverTime: Date.now() }, { headers });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
