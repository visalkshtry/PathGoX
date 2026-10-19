import { cp, mkdir, rm } from "node:fs/promises";
await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("frontend", "dist", { recursive: true });
console.log(
  "Built PathGo frontend in dist/; Vercel serves api/deliveries.js separately.",
);

await cp("frontend/main.html", "dist/index.html");
