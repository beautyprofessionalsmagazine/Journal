// Run after `npm run build`. Runtime test media must not pull repository assets
// into server functions. Static public assets are deployed separately by Next.js.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const dist = path.resolve(root, process.env.JOURNAL_DIST_DIR || ".next");
const traces = (await readdir(path.join(dist, "server", "app"), { recursive: true }))
  .filter((file) => file.endsWith(".nft.json"));
if (!traces.length) throw new Error("No route traces found. Run npm run build first.");

const sizes = new Map();
const results = [];
const lookbookTrace = path.join("admin", "lookbook", "page.js.nft.json");
const pdfWorker = "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs";
let hasLookbookWorker = false;
for (const trace of traces) {
  const filename = path.join(dist, "server", "app", trace);
  const { files } = JSON.parse(await readFile(filename, "utf8"));
  let bytes = 0;
  for (const file of new Set(files)) {
    const absolute = path.resolve(path.dirname(filename), file);
    const relative = path.relative(root, absolute).split(path.sep).join("/");
    if (trace === lookbookTrace && relative === pdfWorker) hasLookbookWorker = true;
    if (/^(public|docs|tests|tmp|\.git)\//.test(relative)) {
      throw new Error(`${trace} unexpectedly bundles repository asset: ${relative}`);
    }
    if (!sizes.has(absolute)) sizes.set(absolute, (await stat(absolute)).size);
    bytes += sizes.get(absolute);
  }
  if (bytes >= 250 * 1024 * 1024) {
    throw new Error(`${trace} exceeds the 250 MiB function budget (${bytes} bytes).`);
  }
  results.push({ route: trace, mib: Number((bytes / 1024 / 1024).toFixed(2)) });
}
if (!hasLookbookWorker) {
  throw new Error(`${lookbookTrace} is missing the PDF cover renderer worker: ${pdfWorker}`);
}
console.log(`Checked ${traces.length} route traces: no repository assets or oversized traces.`);
console.table(results.sort((a, b) => b.mib - a.mib).slice(0, 5));
console.log("Trace sizes are a local check; Vercel's platform packaging is authoritative.");
