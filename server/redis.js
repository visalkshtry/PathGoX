const TTL = 7 * 24 * 60 * 60;
export function redisStore({ url, token }) {
  const endpoint = new URL(url);
  if (endpoint.protocol !== "https:")
    throw new Error("Redis endpoint must use HTTPS.");
  async function command(args) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error("Storage request failed.");
    const data = await res.json();
    if (data.error) throw new Error("Storage command failed.");
    return data.result;
  }
  return {
    async allow(ip, now) {
      const key = `pathgo:rate:${ip}:${Math.floor(now / 3600000)}`;
      const count = await command([
        "EVAL",
        "local c=redis.call('INCR',KEYS[1]); if c==1 then redis.call('EXPIRE',KEYS[1],3600) end; return c",
        1,
        key,
      ]);
      return count <= 20;
    },
    async create(order, now) {
      await command([
        "EVAL",
        "redis.call('SET',KEYS[1],ARGV[1],'EX',ARGV[2]); redis.call('ZADD',KEYS[2],ARGV[3],ARGV[4]); redis.call('ZREMRANGEBYSCORE',KEYS[2],'-inf',ARGV[5]); return 1",
        2,
        `pathgo:order:${order.id}`,
        "pathgo:orders",
        JSON.stringify(order),
        TTL,
        now,
        order.id,
        now - TTL * 1000,
      ]);
    },
    async get(id) {
      const v = await command(["GET", `pathgo:order:${id}`]);
      return v ? JSON.parse(v) : null;
    },
    async list(now) {
      const ids = await command([
        "ZREVRANGEBYSCORE",
        "pathgo:orders",
        "+inf",
        now - TTL * 1000,
        "LIMIT",
        0,
        100,
      ]);
      if (!ids.length) return [];
      const values = await command([
        "MGET",
        ...ids.map((id) => `pathgo:order:${id}`),
      ]);
      return values.filter(Boolean).map((v) => JSON.parse(v));
    },
    async update(order, previousStatus) {
      return Boolean(
        await command([
          "EVAL",
          "local raw=redis.call('GET',KEYS[1]); if not raw then return 0 end; local old=cjson.decode(raw); if old.status~=ARGV[1] then return 0 end; redis.call('SET',KEYS[1],ARGV[2],'KEEPTTL'); return 1",
          1,
          `pathgo:order:${order.id}`,
          previousStatus,
          JSON.stringify(order),
        ]),
      );
    },
  };
}
