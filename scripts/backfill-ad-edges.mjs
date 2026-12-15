// Node 22.18+. Run with an explicit DATABASE_URL. No writes without --apply.
import postgres from "postgres";
import { readStoredBlob } from "../shared/server/read-media.ts";
import { sampleAssetEdges } from "../features/advertising/server/asset-edges.ts";
import { MAX_AD_BYTES } from "../features/advertising/lib/model.ts";

if (!process.env.DATABASE_URL) throw new Error("Set DATABASE_URL explicitly.");
const apply = process.argv.includes("--apply");
const includeTextured = process.argv.includes("--include-textured");
const sql = postgres(process.env.DATABASE_URL, { max: 1 });
try {
  const assets = await sql`
    select a.id, a.url from ad_assets a
    left join ad_asset_edges e on e.asset_id = a.id
    where e.asset_id is null and a.kind in ('static', 'animated')
    order by a.id`;
  let known = 0, failed = 0;
  for (const { id, url } of assets) {
    try {
      const bytes = await readStoredBlob(url, MAX_AD_BYTES);
      const { edgeLeft, edgeRight } = await sampleAssetEdges(bytes, { includeTextured });
      if (apply) {
        await sql`insert into ad_asset_edges (asset_id, edge_left, edge_right)
          values (${id}, ${edgeLeft}, ${edgeRight}) on conflict (asset_id) do nothing`;
      }
      if (edgeLeft && edgeRight) known++;
    } catch {
      console.error("Failed to read, sample or save asset", id);
      failed++;
    }
  }
  console.log(apply ? "Applied" : "Dry run", {
    missing: assets.length, known, unknown: assets.length - known - failed, failed,
  });
  if (failed) process.exitCode = 1;
} finally {
  await sql.end();
}
