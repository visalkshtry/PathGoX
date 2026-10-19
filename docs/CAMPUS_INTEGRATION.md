# UWGB integration handoff

## Shipped now

The app opens UWGB's official Dining page, where users can reach Transact Mobile Ordering. A student can enter a dining receipt reference and choose proposed pickup/drop-off stops. The app never collects UWGB passwords, meal-plan credentials, or card information.

A reference is user-entered and unverified. Request acceptance means the dispatch team accepted a request, not that Transact validated the food order. Store payment, fulfillment permission, readiness, and recipient identity must be verified by an operator before pickup.

## Needed from UWGB / dining provider

- Confirm which campus app should expose PathGo (Dining/Transact, Navigate, or another university app).
- An approved link or navigation tile pointing to the deployed PathGo URL.
- For automatic ordering handoff: authorized API/webhook documentation, sandbox credentials, provider order identifiers and readiness events, payment/meal-plan ownership, and test orders.
- For campus login: a university-approved identity-provider application, redirect URIs, scope/claim agreement, and staff authorization policy.
- Approved accessible routes, pickup permissions, operating hours, handoff locations, assistance contacts, and retention expectations.

Until these exist, do not label a customer-supplied reference as verified or claim automatic campus integration. No speculative third-party endpoints or authentication bypasses are implemented.

## Current API

All responses use `Cache-Control: no-store`. Errors return JSON `{ "error": "..." }`.

| Action | Request | Access |
| --- | --- | --- |
| Read mode | `GET /api/deliveries?action=config` | Public |
| Create request | `POST /api/deliveries` | Enabled pilot, rate limited |
| Read one | `GET /api/deliveries?id=ID` | Per-request customer key or dispatch key |
| List latest 100 | `GET /api/deliveries` | Dispatch key |
| Change status | `PATCH /api/deliveries?id=ID` | Dispatch key; customer limited to early cancellation |

Keys use the `Authorization: Bearer ...` header. Keep them out of URLs and logs. Request JSON:

```json
{
  "name": "First name",
  "pickup": "union",
  "destination": "library",
  "reference": "existing-order-reference",
  "notes": "Meet at main entrance",
  "items": []
}
```

Allowed stop IDs are in `frontend/domain.js`. They represent proposed stops; they are not coordinates or navigation instructions. Create returns an order and a random `customerToken`. Only its hash is stored server-side. Store the returned token on the customer's own device to enable future access; a token is not identity verification. PATCH body is `{ "status": "accepted" }`, for example.

Lifecycle: `requested → accepted → picked_up → en_route → arrived → delivered`. An operator can cancel any nonterminal state. Customers can cancel only `requested` or `accepted`.

## Future robot connection

Build a separate authenticated gateway for your team's robot/ROS system. Keep navigation and emergency-stop responsibilities in the robot safety stack. A future gateway should validate approved routes, map delivery IDs to missions, handle acknowledgments/retries/idempotency, and publish timestamped telemetry. Do not translate a web dispatch click directly into an unvalidated movement command.

No real robot is connected by this change. Demo progress is a manual simulation; pilot progress is team-reported status, not live location.

## Production gaps

Before an unattended or broad launch: campus authentication and staff role management, verified provider handoff, recipient recovery flow, audited staff events, abuse controls appropriate to campus NAT, operating availability/capacity, accessible-route approvals, real-time transport, support workflows, and monitoring. Payments and purchase contracts remain with the official dining provider.
