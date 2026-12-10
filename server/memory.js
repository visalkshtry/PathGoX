// In-memory delivery store for local development and the PathGoX robot simulator.
// Same interface as redisStore. One shared instance per process; data is lost on restart.
// api/deliveries.js only uses it when PATHGO_MEMORY_STORE=true and not on Vercel.
const TTL_MS = 7 * 24 * 60 * 60 * 1000;
let shared;
export function memoryStore() {
  if (shared) return shared;
  const orders = new Map();
  const hits = new Map();
  shared = {
    async allow(ip, now) {
      const key = `${ip}:${Math.floor(now / 3600000)}`;
      const count = (hits.get(key) || 0) + 1;
      hits.set(key, count);
      return count <= 20;
    },
    async create(order, now) {
      orders.set(order.id, { order: structuredClone(order), at: now });
    },
    async get(id) {
      const row = orders.get(id);
      return row ? structuredClone(row.order) : null;
    },
    async list(now) {
      return [...orders.values()]
        .filter((row) => row.at > now - TTL_MS)
        .sort((a, b) => b.at - a.at)
        .slice(0, 100)
        .map((row) => structuredClone(row.order));
    },
    async update(order, previousStatus) {
      const row = orders.get(order.id);
      if (!row || row.order.status !== previousStatus) return false;
      row.order = structuredClone(order);
      return true;
    },
  };
  return shared;
}
