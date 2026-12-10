import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname } from "node:path";
import handler from "../api/deliveries.js";
const root = resolve("frontend");
createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/api/deliveries") {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 8192) {
        res.writeHead(413).end();
        return;
      }
    }
    req.body = body || {};
    req.query = Object.fromEntries(url.searchParams);
    res.status = (n) => ((res.statusCode = n), res);
    res.json = (data) => {
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify(data));
    };
    return handler(req, res);
  }
  let path;
  try {
    path = resolve(
      root,
      "." +
        decodeURIComponent(url.pathname === "/" ? "/main.html" : url.pathname),
    );
  } catch {
    res.writeHead(400).end();
    return;
  }
  if (!path.startsWith(root + "/")) {
    res.writeHead(403).end();
    return;
  }
  try {
    const bytes = await readFile(path);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html",
        ".js": "text/javascript",
        ".css": "text/css",
        ".svg": "image/svg+xml",
        ".webp": "image/webp",
        ".webmanifest": "application/manifest+json",
      }[extname(path)] || "application/octet-stream",
    );
    res.end(bytes);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(process.env.PORT || 4173, () =>
  console.log("PathGoX is ready on port " + (process.env.PORT || 4173)),
);
