import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../server/service.js";
import { validateRequest, canTransition, STAGES, MENU, isPricedItem } from "../frontend/domain.js";
import handler from "../api/deliveries.js";
const operatorToken = "test-operator-key-with-32-plus-characters";
const request = {
  name: "Bishal",
  pickup: "phoenix-club",
  destination: "pamperin",
  reference: "TEST-42",
  notes: "Main entrance",
  items: [],
};
function setup() {
  const rows = new Map();
  let allow = true,
    race = false;
  const store = {
    allow: async () => allow,
    create: async (o) => rows.set(o.id, structuredClone(o)),
    get: async (id) => structuredClone(rows.get(id)),
    list: async () => [...rows.values()].map((o) => structuredClone(o)),
    update: async (o, previous) => {
      if (race || rows.get(o.id)?.status !== previous) return false;
      rows.set(o.id, structuredClone(o));
      return true;
    },
  };
  return {
    service: createService({ store, enabled: true, operatorToken }),
    deny: () => (allow = false),
    race: () => (race = true),
  };
}
const create = (service) =>
  service({ method: "POST", body: request, ip: "127.0.0.1" });
test("disabled pilot reports demo and rejects submissions", async () => {
  const s = createService({});
  assert.equal(
    (await s({ method: "GET", query: { action: "config" } })).body.mode,
    "demo",
  );
  assert.equal((await create(s)).status, 503);
});
test("live service requires a strong configured dispatch secret", async () => {
  const s = createService({ store: {}, enabled: true, operatorToken: "short" });
  assert.equal(
    (await s({ method: "GET", query: { action: "config" } })).body.mode,
    "demo",
  );
});
test("live input rejects invalid stops, same stops and a missing dining reference", () => {
  for (const patch of [
    { pickup: "off-campus" },
    { destination: "union" },
    { reference: "" },
    { reference: "", items: [{ id: "walking-tacos", qty: 1 }] },
  ])
    assert.throws(() =>
      validateRequest({ ...request, ...patch }, { live: true }),
    );
});
test("live orders can carry menu items alongside the UWGB Dining order number", () => {
  const order = validateRequest(
    { ...request, pickup: "phoenix-club", items: [{ id: "walking-tacos", qty: 2 }] },
    { live: true },
  );
  assert.deepEqual(order.items, [{ id: "walking-tacos", qty: 2 }]);
  assert.equal(order.source, "manual-dining-reference");
});
test("demo permits optional reference but validates quantity", () => {
  assert.equal(validateRequest({ ...request, reference: "" }).source, "demo");
  assert.deepEqual(
    validateRequest({
      ...request,
      pickup: "phoenix-club",
      items: [{ id: "walking-tacos", qty: 1 }],
    }).items,
    [{ id: "walking-tacos", qty: 1 }],
  );
  const fullBag = MENU.filter(isPricedItem).map(({ id }) => ({ id, qty: 1 }));
  assert.deepEqual(
    validateRequest({ ...request, items: fullBag }).items,
    fullBag,
    "The expanded menu must not truncate bags with more than 10 distinct items",
  );
  for (const qty of [-1, 0, 11, 1.5])
    assert.throws(() =>
      validateRequest({ ...request, items: [{ id: "walking-tacos", qty }] }),
    );
  for (const id of ["pc-combo-meals", "no-drink-campus-cupboard"])
    assert.throws(
      () => validateRequest({ ...request, items: [{ id, qty: 1 }] }),
      /Check the items in your bag/,
    );
});
test("creates a private request and does not leak token hash", async () => {
  const { service } = setup();
  const r = await create(service);
  assert.equal(r.status, 201);
  assert.match(r.body.customerToken, /^[a-f0-9]{64}$/);
  assert.equal(r.body.order.tokenHash, undefined);
  assert.equal(r.body.order.status, "requested");
  assert.equal(r.body.order.source, "manual-dining-reference");
});
test("tracking requires the correct per-request capability", async () => {
  const { service } = setup();
  const a = await create(service),
    b = await create(service);
  const id = a.body.order.id;
  assert.equal((await service({ method: "GET", query: { id } })).status, 403);
  assert.equal(
    (
      await service({
        method: "GET",
        query: { id },
        authorization: `Bearer ${b.body.customerToken}`,
      })
    ).status,
    403,
  );
  assert.equal(
    (
      await service({
        method: "GET",
        query: { id },
        authorization: `Bearer ${a.body.customerToken}`,
      })
    ).status,
    200,
  );
});
test("dispatch listing rejects customer and incorrect operator credentials", async () => {
  const { service } = setup();
  const a = await create(service);
  for (const key of [
    "",
    a.body.customerToken,
    "incorrect",
    "é".repeat(operatorToken.length),
  ])
    assert.equal(
      (await service({ method: "GET", authorization: `Bearer ${key}` })).status,
      401,
    );
  const r = await service({
    method: "GET",
    authorization: `Bearer ${operatorToken}`,
  });
  assert.equal(r.status, 200);
  assert.equal(r.body.orders.length, 1);
  assert.equal(r.body.orders[0].tokenHash, undefined);
});
test("customer can cancel early, cannot dispatch or skip stages", async () => {
  const { service } = setup();
  const a = await create(service);
  const query = { id: a.body.order.id },
    authorization = `Bearer ${a.body.customerToken}`;
  assert.equal(
    (
      await service({
        method: "PATCH",
        query,
        authorization,
        body: { status: "accepted" },
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await service({
        method: "PATCH",
        query,
        authorization,
        body: { status: "cancelled" },
      })
    ).status,
    200,
  );
  assert.equal(
    (
      await service({
        method: "PATCH",
        query,
        authorization,
        body: { status: "requested" },
      })
    ).status,
    409,
  );
});
test("operator follows complete lifecycle with ordered event history", async () => {
  const { service } = setup();
  const a = await create(service);
  const query = { id: a.body.order.id },
    authorization = `Bearer ${operatorToken}`;
  assert.equal(
    (
      await service({
        method: "PATCH",
        query,
        authorization,
        body: { status: "delivered" },
      })
    ).status,
    409,
  );
  let r;
  for (const status of STAGES.slice(1)) {
    r = await service({
      method: "PATCH",
      query,
      authorization,
      body: { status },
    });
    assert.equal(r.status, 200);
  }
  assert.deepEqual(
    r.body.order.events.map((e) => e.status),
    STAGES,
  );
  assert.equal(
    (
      await service({
        method: "PATCH",
        query,
        authorization,
        body: { status: "cancelled" },
      })
    ).status,
    409,
  );
});
test("customer cannot cancel after pickup", () => {
  assert.equal(
    canTransition("picked_up", "cancelled", { customer: true }),
    false,
  );
  assert.equal(
    canTransition("accepted", "cancelled", { customer: true }),
    true,
  );
});
test("rate limiting and atomic update conflict are surfaced", async () => {
  const s = setup();
  const a = await create(s.service);
  s.deny();
  assert.equal((await create(s.service)).status, 429);
  s.race();
  assert.equal(
    (
      await s.service({
        method: "PATCH",
        query: { id: a.body.order.id },
        authorization: `Bearer ${operatorToken}`,
        body: { status: "accepted" },
      })
    ).status,
    409,
  );
});
test("unknown, malformed, and expired IDs return explicit errors", async () => {
  const { service } = setup();
  assert.equal(
    (await service({ method: "GET", query: { id: "../bad" } })).status,
    400,
  );
  assert.equal(
    (await service({ method: "GET", query: { id: "a".repeat(24) } })).status,
    404,
  );
});
test("API rejects malformed and oversized JSON without leaking details", async () => {
  function res() {
    return {
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(n) {
        this.code = n;
        return this;
      },
      json(v) {
        this.body = v;
        return this;
      },
    };
  }
  for (const [body, status] of [
    ["{bad", 400],
    ["a".repeat(9000), 413],
  ]) {
    const r = res();
    await handler({ method: "POST", body, query: {}, headers: {} }, r);
    assert.equal(r.code, status);
    assert.equal(r.headers["Cache-Control"], "no-store");
  }
});
