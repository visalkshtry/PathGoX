import test from "node:test";
import assert from "node:assert/strict";
import { memoryStore } from "../server/memory.js";
import handler from "../api/deliveries.js";
import { LOCATIONS, PICKUP_LOCATIONS, validateRequest } from "../frontend/domain.js";

const token = "test-operator-key-with-32-plus-characters";

function call(method, { query = {}, body = {}, auth = "" } = {}) {
  const r = { headers: {} };
  r.setHeader = (k, v) => (r.headers[k] = v);
  r.status = (n) => ((r.code = n), r);
  r.json = (data) => ((r.body = data), r);
  return handler(
    { method, query, body, headers: auth ? { authorization: `Bearer ${auth}` } : {} },
    r,
  ).then(() => r);
}

function withEnv(vars, fn) {
  const saved = { ...process.env };
  Object.assign(process.env, vars);
  return fn().finally(() => {
    for (const k of Object.keys(process.env)) if (!(k in saved)) delete process.env[k];
    Object.assign(process.env, saved);
  });
}

test("memory store compare-and-set only applies from the expected status", async () => {
  const s = memoryStore();
  const order = { id: "a".repeat(24), status: "requested" };
  await s.create(order, Date.now());
  assert.equal(await s.update({ ...order, status: "picked_up" }, "accepted"), false);
  assert.equal(await s.update({ ...order, status: "accepted" }, "requested"), true);
  assert.equal((await s.get(order.id)).status, "accepted");
  assert.ok((await s.list(Date.now())).some((o) => o.id === order.id));
  assert.equal(await s.get("b".repeat(24)), null);
});

test("only the Phoenix Club to Pamperin Hall route is offered", () => {
  assert.deepEqual(LOCATIONS.map((l) => l.id), ["pamperin"]);
  assert.deepEqual(PICKUP_LOCATIONS.map((l) => l.id), ["phoenix-club"]);
  const base = { name: "Maya", pickup: "phoenix-club", destination: "pamperin", reference: "SIM-0", notes: "", items: [] };
  for (const patch of [{ pickup: "union" }, { pickup: "einstein-bros-bagels" }, { destination: "library" }])
    assert.throws(() => validateRequest({ ...base, ...patch }, { live: true }));
});

test("Pamperin Hall is a valid live destination", () => {
  assert.ok(LOCATIONS.some((l) => l.id === "pamperin"));
  validateRequest(
    { name: "Maya", pickup: "phoenix-club", destination: "pamperin", reference: "SIM-1", notes: "", items: [] },
    { live: true },
  );
});

test("local memory store runs the full operator lifecycle through the API", () =>
  withEnv(
    { PILOT_ENABLED: "true", DISPATCH_TOKEN: token, PATHGO_MEMORY_STORE: "true" },
    async () => {
      delete process.env.VERCEL;
      delete process.env.UPSTASH_REDIS_REST_URL;
      const config = await call("GET", { query: { action: "config" } });
      assert.equal(config.body.mode, "pilot");
      const created = await call("POST", {
        body: { name: "Maya", pickup: "phoenix-club", destination: "pamperin", reference: "SIM-2", notes: "", items: [] },
      });
      assert.equal(created.code, 201);
      const id = created.body.order.id;
      for (const status of ["accepted", "picked_up", "en_route", "arrived", "delivered"]) {
        const r = await call("PATCH", { query: { id }, body: { status }, auth: token });
        assert.equal(r.code, 200, status);
      }
      const list = await call("GET", { auth: token });
      assert.equal(list.body.orders.find((o) => o.id === id).status, "delivered");
    },
  ));

test("memory store is never used on Vercel", () =>
  withEnv(
    { PILOT_ENABLED: "true", DISPATCH_TOKEN: token, PATHGO_MEMORY_STORE: "true", VERCEL: "1" },
    async () => {
      delete process.env.UPSTASH_REDIS_REST_URL;
      const config = await call("GET", { query: { action: "config" } });
      assert.equal(config.body.mode, "demo");
    },
  ));
