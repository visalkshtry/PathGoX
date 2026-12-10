import test from "node:test";
import assert from "node:assert/strict";
import { createService } from "../server/service.js";
import { validateLocation } from "../frontend/domain.js";
import { campusMapSvg, projectLatLon, snapToRoute, CAMPUS_MAP } from "../frontend/campus-map.js";

const operatorToken = "test-operator-key-with-32-plus-characters";
const at = { lat: 44.5329, lon: -87.9193, heading: 12.5, remainingMeters: 64, etaSeconds: 200 };

function setup() {
  const rows = new Map();
  const store = {
    allow: async () => true,
    create: async (o) => rows.set(o.id, structuredClone(o)),
    get: async (id) => structuredClone(rows.get(id)),
    list: async () => [...rows.values()].map((o) => structuredClone(o)),
    update: async (o, previous) => {
      if (rows.get(o.id)?.status !== previous) return false;
      rows.set(o.id, structuredClone(o));
      return true;
    },
  };
  return createService({ store, enabled: true, operatorToken });
}
const op = { authorization: `Bearer ${operatorToken}` };

async function moving(service) {
  const created = await service({
    method: "POST",
    ip: "127.0.0.1",
    body: { name: "Maya", pickup: "phoenix-club", destination: "pamperin", reference: "SIM-7", notes: "", items: [] },
  });
  const { order, customerToken } = created.body;
  for (const status of ["accepted", "picked_up", "en_route"])
    await service({ method: "PATCH", query: { id: order.id }, body: { status }, ...op });
  return { id: order.id, customer: { authorization: `Bearer ${customerToken}` } };
}

test("robot gateway can post live position and ETA; customers can read but not post it", async () => {
  const service = setup();
  const { id, customer } = await moving(service);
  const posted = await service({ method: "PATCH", query: { id }, body: { location: at }, ...op });
  assert.equal(posted.status, 200);
  assert.equal(posted.body.order.status, "en_route");
  assert.equal(posted.body.order.events.length, 4, "a position update is not a lifecycle event");
  const seen = await service({ method: "GET", query: { id }, ...customer });
  assert.deepEqual(
    { ...seen.body.order.robot, at: undefined },
    { ...at, at: undefined },
  );
  assert.ok(Date.parse(seen.body.order.robot.at));
  const forged = await service({ method: "PATCH", query: { id }, body: { location: at }, ...customer });
  assert.equal(forged.status, 403);
});

test("position is only accepted while the delivery is moving and on campus", async () => {
  const service = setup();
  const { id } = await moving(service);
  for (const bad of [{ lat: 40, lon: -87.92 }, { lat: 44.533, lon: "x" }, { ...at, etaSeconds: -1 }, null])
    assert.equal((await service({ method: "PATCH", query: { id }, body: { location: bad }, ...op })).status, 400);
  for (const status of ["arrived", "delivered"])
    await service({ method: "PATCH", query: { id }, body: { status }, ...op });
  assert.equal((await service({ method: "PATCH", query: { id }, body: { location: at }, ...op })).status, 409);
});

test("validateLocation keeps only known numeric fields", () => {
  assert.deepEqual(validateLocation({ ...at, extra: "<script>" }), at);
  assert.throws(() => validateLocation({ lat: 44.533 }));
});

test("campus map draws the robot on its route, never beyond it", () => {
  // A position 15 m east of the concrete walk is drawn on the walk, not on the grass.
  const onWalk = CAMPUS_MAP.routePoints[4];
  const off = [onWalk[0] + 15, onWalk[1]];
  const snap = snapToRoute(off);
  assert.ok(Math.abs(snap.x - onWalk[0]) < 1.5, "snapped back onto the route");
  const svg = campusMapSvg(at);
  const s2 = snapToRoute(projectLatLon(at.lat, at.lon));
  assert.match(svg, new RegExp(`translate\\(${Math.round(s2.x * 10) / 10} ${Math.round(s2.y * 10) / 10}\\)`));
  assert.match(svg, /map-route-done/);
  // Past the end of the route the marker stays at the drop-off.
  const end = CAMPUS_MAP.routePoints.at(-1);
  const past = snapToRoute([end[0] + 40, end[1] - 30]);
  assert.deepEqual([Math.round(past.x), Math.round(past.y)], [Math.round(end[0]), Math.round(end[1])]);
  assert.doesNotMatch(campusMapSvg(null), /map-robot/);
  assert.match(svg, /Pamperin Hall/);
});

test("locationName resolves both the pickup and the drop-off", async () => {
  const { locationName } = await import("../frontend/domain.js");
  assert.equal(locationName("phoenix-club"), "Phoenix Club (University Union)");
  assert.equal(locationName("pamperin"), "Keith A. Pamperin Hall");
});
