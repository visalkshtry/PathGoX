import { createService } from "../server/service.js";
import { redisStore } from "../server/redis.js";
import { memoryStore } from "../server/memory.js";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  try {
    const env = process.env;
    const store =
      env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN
        ? redisStore({
            url: env.UPSTASH_REDIS_REST_URL,
            token: env.UPSTASH_REDIS_REST_TOKEN,
          })
        : env.PATHGO_MEMORY_STORE === "true" && !env.VERCEL
          ? memoryStore()
          : null;
    const service = createService({
      store,
      enabled: env.PILOT_ENABLED === "true",
      operatorToken: env.DISPATCH_TOKEN || "",
    });
    let body = req.body || {};
    if (typeof body === "string") {
      if (body.length > 8192)
        return res.status(413).json({ error: "Request too large." });
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({ error: "Invalid JSON." });
      }
    }
    if (JSON.stringify(body).length > 8192)
      return res.status(413).json({ error: "Request too large." });
    const response = await service({
      method: req.method,
      query: req.query,
      authorization: req.headers.authorization || "",
      body,
      ip: String(req.headers["x-forwarded-for"] || "unknown")
        .split(",")[0]
        .trim(),
    });
    return res.status(response.status).json(response.body);
  } catch {
    return res
      .status(503)
      .json({
        error:
          "The delivery service is temporarily unavailable. Please try again.",
      });
  }
}
