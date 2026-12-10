import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { basename, extname } from "node:path";
import { MENU_PHOTOS } from "../frontend/domain.js";

await rm("dist", { recursive: true, force: true });
await mkdir("dist/assets", { recursive: true });

// HTML and the manifest revalidate; content-hashed assets can be cached safely.
const assets = new Map();
async function emitAsset(source, content) {
  const bytes = content ?? await readFile(`frontend/${source}`);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const ext = extname(source);
  const output = `assets/${basename(source, ext)}.${hash}${ext}`;
  await writeFile(`dist/${output}`, bytes);
  assets.set(source, output);
  console.log(`  ${output} — ${(Buffer.byteLength(bytes) / 1024).toFixed(1)} kB`);
  return output;
}

for (const src of new Set(Object.values(MENU_PHOTOS).flatMap((p) => [p.src, p.thumb]))) await emitAsset(src);
let domainSource = await readFile("frontend/domain.js", "utf8");
for (const [source, output] of assets) domainSource = domainSource.replaceAll(`"${source}"`, `"${output}"`);
const domain = await emitAsset("domain.js", domainSource);
const campusMap = await emitAsset("campus-map.js");
await emitAsset("assets/robot.svg");
let appSource = await readFile("frontend/app.js", "utf8");
for (const [source, output] of assets) appSource = appSource.replaceAll(`"${source}"`, `"${output}"`);
const app = appSource
  .replace('"./domain.js"', `"./${basename(domain)}"`)
  .replace('"./campus-map.js"', `"./${basename(campusMap)}"`);
await emitAsset("app.js", app);
await emitAsset("styles.css");
await emitAsset("assets/icon.svg");
await emitAsset("assets/apple-touch-icon.png");

let html = await readFile("frontend/main.html", "utf8");
for (const [source, output] of assets) {
  html = html.replaceAll(`"${source}"`, `"${output}"`);
}
const manifest = JSON.parse(await readFile("frontend/manifest.webmanifest", "utf8"));
manifest.icons = manifest.icons.map((icon) => ({ ...icon, src: assets.get(icon.src) ?? icon.src }));
await writeFile("dist/manifest.webmanifest", JSON.stringify(manifest, null, 2) + "\n");
await writeFile("dist/index.html", html);
await writeFile("dist/main.html", html);
console.log("Built PathGoX with versioned assets; Vercel serves api/deliveries.js separately.");
