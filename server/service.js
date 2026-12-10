import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import {
  validateRequest,
  canTransition,
  validateLocation,
  LIVE_STATUSES,
} from "../frontend/domain.js";
export const digest = (s) => createHash("sha256").update(s).digest("hex");
const equal = (a, b) =>
  typeof a === "string" &&
  typeof b === "string" &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
const publicOrder = ({ tokenHash, ...order }) => order;
export function createService({
  store,
  enabled = false,
  operatorToken = "",
  now = () => Date.now(),
}) {
  const live = enabled && operatorToken.length >= 32 && Boolean(store);
  return async ({
    method,
    query = {},
    authorization = "",
    body = {},
    ip = "unknown",
  }) => {
    const token = authorization.startsWith("Bearer ")
      ? authorization.slice(7)
      : "";
    const operator = live && equal(token, operatorToken);
    const fail = (status, error) => ({ status, body: { error } });
    if (method === "GET" && query.action === "config")
      return {
        status: 200,
        body: {
          mode: live ? "pilot" : "demo",
          diningSync: false,
          robotConnected: false,
        },
      };
    if (!live)
      return fail(503, "The supervised pilot is not enabled. Use demo mode.");
    if (method === "POST") {
      if (!(await store.allow(digest(ip).slice(0, 24), now())))
        return fail(429, "Too many requests. Please try again later.");
      let data;
      try {
        data = validateRequest(body, { live: true });
      } catch (e) {
        return fail(400, e.message);
      }
      const customerToken = randomBytes(32).toString("hex");
      const createdAt = new Date(now()).toISOString();
      const order = {
        ...data,
        id: randomBytes(12).toString("hex"),
        tokenHash: digest(customerToken),
        status: "requested",
        createdAt,
        updatedAt: createdAt,
        events: [{ status: "requested", at: createdAt }],
      };
      await store.create(order, now());
      return {
        status: 201,
        body: { order: publicOrder(order), customerToken },
      };
    }
    if (method === "GET" && !query.id) {
      if (!operator) return fail(401, "Sign in with the dispatch access key.");
      return {
        status: 200,
        body: { orders: (await store.list(now())).map(publicOrder) },
      };
    }
    if (!/^[a-f0-9]{24}$/.test(query.id || ""))
      return fail(400, "Invalid request ID.");
    const order = await store.get(query.id);
    if (!order) return fail(404, "Delivery request not found or expired.");
    if (!operator && !equal(digest(token), order.tokenHash))
      return fail(403, "This request needs its tracking key.");
    if (method === "GET")
      return { status: 200, body: { order: publicOrder(order) } };
    if (method === "PATCH" && body.location !== undefined) {
      // Live robot position, ETA and distance left: only from the robot gateway (dispatch key),
      // only while the delivery is moving. Not an event; the status is unchanged.
      if (!operator)
        return fail(403, "Only the delivery team can update the robot position.");
      if (!LIVE_STATUSES.includes(order.status))
        return fail(409, "Live position is only shared while the delivery is in progress.");
      let location;
      try {
        location = validateLocation(body.location);
      } catch (e) {
        return fail(400, e.message);
      }
      const next = {
        ...order,
        robot: { ...location, at: new Date(now()).toISOString() },
      };
      if (!(await store.update(next, order.status)))
        return fail(409, "The request changed. Refresh and try again.");
      return { status: 200, body: { order: publicOrder(next) } };
    }
    if (method === "PATCH") {
      if (!canTransition(order.status, body.status, { customer: !operator }))
        return fail(
          409,
          "This status change is not available. Refresh the request.",
        );
      const updatedAt = new Date(now()).toISOString();
      const next = {
        ...order,
        status: body.status,
        updatedAt,
        events: [...order.events, { status: body.status, at: updatedAt }],
      };
      if (!(await store.update(next, order.status)))
        return fail(409, "The request changed. Refresh and try again.");
      return { status: 200, body: { order: publicOrder(next) } };
    }
    return fail(405, "Method not allowed.");
  };
}
