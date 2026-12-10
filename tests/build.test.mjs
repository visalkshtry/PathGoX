import test from "node:test";
import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, access, appendFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { JSDOM } from "jsdom";
import { MENU_PHOTOS } from "../frontend/domain.js";

test("production assets resolve and module URLs change together when the menu changes", async () => {
  const cwd = await mkdtemp(join(tmpdir(), "pathgo-build-"));
  try {
    await cp(new URL("../frontend", import.meta.url), join(cwd, "frontend"), { recursive: true });
    const build = () => {
      const result = spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/build.mjs", import.meta.url))], { cwd, encoding: "utf8" });
      assert.equal(result.status, 0, result.stderr);
    };
    const inspect = async () => {
      const root = join(cwd, "dist");
      const html = await readFile(join(root, "index.html"), "utf8");
      assert.equal(html, await readFile(join(root, "main.html"), "utf8"));
      const dom = new JSDOM(html);
      try {
        for (const el of dom.window.document.querySelectorAll("[src], [href]")) {
          const path = el.getAttribute("src") ?? el.getAttribute("href");
          if (/^(https?:|#)/.test(path)) continue;
          await access(join(root, path));
          if (path !== "manifest.webmanifest") assert.match(path, /^assets\/[\w-]+\.[a-f0-9]{12}\.(js|css|svg|png)$/);
        }
        const app = dom.window.document.querySelector('script[type="module"]').getAttribute("src");
        const source = await readFile(join(root, app), "utf8");
        const domain = source.match(/from\s+"(\.\/domain\.[a-f0-9]{12}\.js)"/)[1];
        let expectedDomain = await readFile(join(cwd, "frontend/domain.js"), "utf8");
        const files = await readdir(join(root, "assets"));
        for (const src of new Set(Object.values(MENU_PHOTOS).flatMap((p) => [p.src, p.thumb]))) {
          const photo = files.find((file) => file.startsWith(basename(src, ".webp") + ".") && file.endsWith(".webp"));
          assert(photo, `Missing built photo: ${src}`);
          assert.deepEqual(
            await readFile(join(root, "assets", photo)),
            await readFile(join(cwd, "frontend", src)),
            "Binary photos must survive the build unchanged",
          );
          expectedDomain = expectedDomain.replaceAll(src, `assets/${photo}`);
        }
        assert.equal(
          await readFile(resolve(root, dirname(app), domain), "utf8"),
          expectedDomain,
        );
        const manifest = JSON.parse(await readFile(join(root, "manifest.webmanifest"), "utf8"));
        for (const icon of manifest.icons) await access(join(root, icon.src));
        return { app, domain };
      } finally {
        dom.window.close();
      }
    };
    build();
    const before = await inspect();
    await appendFile(join(cwd, "frontend/domain.js"), "\n// Updated menu fixture\n");
    build();
    const after = await inspect();
    assert.notEqual(before.domain, after.domain);
    assert.notEqual(before.app, after.app);
  } finally {
    await rm(cwd, { recursive: true, force: true });
  }
});

test("every menu photo belongs to a real menu item and carries a licence credit", async () => {
  const { MENU, MENU_PHOTOS } = await import("../frontend/domain.js");
  const ids = new Set(MENU.map((m) => m.id));
  for (const [id, photo] of Object.entries(MENU_PHOTOS)) {
    assert.ok(ids.has(id), `photo for unknown item ${id}`);
    assert.match(photo.src, /^assets\/menu\/.+\.webp$/);
    assert.equal(photo.thumb, photo.src.replace(/\.webp$/, "-sm.webp"), id);
    assert.ok(photo.alt && photo.credit, id);
    if (photo.source) assert.ok(photo.source.startsWith("https://commons.wikimedia.org/"), id);
  }
});
