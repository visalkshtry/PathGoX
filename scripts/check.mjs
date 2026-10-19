import { readFile, access, readdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
const html = await readFile("frontend/main.html", "utf8");
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
assert.equal(new Set(ids).size, ids.length, "Duplicate HTML IDs");
for (const match of html.matchAll(/(?:href|src)="([^"#]+)"/g)) {
  const p = match[1];
  if (!/^https?:/.test(p)) await access("frontend/" + p);
}
const app = await readFile("frontend/app.js", "utf8");
for (const match of app.matchAll(/\$\(["']#([A-Za-z][\w-]*)["']\)/g))
  assert(ids.includes(match[1]), `Missing element ${match[1]}`);
for (const dir of ["frontend", "server", "api", "scripts", "tests"])
  for (const file of await readdir(dir))
    if (/\.m?js$/.test(file)) {
      const r = spawnSync(process.execPath, ["--check", `${dir}/${file}`], {
        encoding: "utf8",
      });
      assert.equal(r.status, 0, r.stderr);
    }
JSON.parse(await readFile("vercel.json", "utf8"));
JSON.parse(await readFile("frontend/manifest.webmanifest", "utf8"));
console.log(
  "JavaScript syntax, HTML element references, local assets, and deployment configuration checked.",
);
