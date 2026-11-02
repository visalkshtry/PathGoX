# PathGo — UWGB Campus Delivery

PathGo extends the existing Dhok-/Doka storefront into a responsive campus delivery app. It preserves the repository's vanilla HTML/CSS/JavaScript approach and expands its category/search/card flow into requests, tracking, and team dispatch. The working brand is **PathGo**.

## What works

- Mobile and desktop storefront based on the supplied delivery-site reference.
- Search, category and budget filters, price/name sorting, Phoenix Club menu, item counts, and a running demo bag subtotal.
- Tab-local handoff drafts survive reloads; Phoenix Club menu bags keep the correct pickup, and keyboard focus stays on quantity controls.
- Campus pickup/destination selection and validated handoff requests.
- Browser-persistent demo orders with a manually advanced delivery timeline.
- Team dispatch queue and cancellation/completion states.
- Official UWGB Dining link and manual existing-order reference handoff.
- Vercel Node API with optional shared Upstash Redis persistence, per-request tracking keys, protected dispatch, creation rate limits, and atomic status updates.
- Standalone web-app manifest. No native iOS/Android binary or push notification service is included.

**The default is a clearly labeled demo.** No real food is purchased, no payment is collected, and no robot moves. Menu names and prices are transcribed from the supplied Phoenix Club screenshots (`IMG_9238.PNG` through `IMG_9244.PNG`), rather than synced with live dining data. The 40 priced items can be added to the demo bag; PC Combo Meals and the Campus Cupboard donation option show “Price not listed” and cannot be added. Proposed handoff locations are illustrative, not an approved service area.

## Run locally

Requires Node.js 22.x. There are no third-party runtime dependencies.

```sh
npm install
npm run dev
```

Open http://localhost:4173. API configuration defaults to demo mode. `frontend/main.html` is the canonical storefront. Run through the server rather than opening the HTML as a file, because it uses JavaScript modules.

```sh
npm run check
npm test
npm run build
```

The build emits HTML, the web-app manifest, and content-hashed JavaScript, CSS, and used SVG assets into `dist/`. Versioned assets use immutable browser caching; HTML and the manifest revalidate so releases load the current files. Vercel builds `api/deliveries.js` separately. The original `myproject/` Django scaffold remains as legacy source and is **not** the deployment entrypoint. Its original template has not been ported; use the root Node commands for this app.

## Deploy to Vercel

1. Push this branch to your GitHub repository and import the repository in Vercel.
2. Select the repository **root** (not `myproject/` or `frontend/`). Framework preset: **Other**.
3. `vercel.json` configures `npm run build` and output directory `dist`.
4. Deploy without environment variables for the public demo.
5. Verify the preview, then promote it to production in your project. A GitHub integration can redeploy future commits.

The active Git remote is `visalkshtry/PathGoX`. See [deployment status](docs/DEPLOYMENT_STATUS.md) for the latest verified Vercel release and remaining verification limits. Direct Vercel deployments include local working-tree changes; they do not push those changes to GitHub.

## Enable a supervised pilot

Create a dedicated Upstash Redis database, configure the following **server-side Vercel environment variables**, then redeploy:

| Variable | Value |
| --- | --- |
| `PILOT_ENABLED` | `true` |
| `UPSTASH_REDIS_REST_URL` | Your HTTPS Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Database write credential |
| `DISPATCH_TOKEN` | Random secret of at least 32 characters |

Generate a dispatch key privately, for example with `openssl rand -hex 32`. Never commit it, place it in frontend code, or reuse a campus password. The dispatch key stays in browser memory only. For local pilot development, load your private `.env` with `node --env-file=.env scripts/dev.mjs`; it is ignored by Git.

Pilot mode accepts an **existing dining order reference**, not purchases from the displayed menu. It records requests for the team to verify; it does not verify whether a Transact order exists or is paid. Team members manually advance delivery status. Customers can cancel before pickup; operators can cancel any nonterminal request. Tracking URLs do not embed customer secrets. Pilot customers use a device-specific tracking key, not a verified campus login.

Requests expire after **seven days**. The dispatch queue returns the latest 100 requests in that period. Redis status updates use compare-and-set to prevent stale operators from overwriting a newer status. Creation is limited to 20 requests per IP per hour; users behind campus NAT may share this limit. Adopt institutional authentication and a suitable rate-limit policy before wider service.

## Campus and robot integration

UWGB's official dining page identifies **Transact Mobile Ordering**:
https://www.uwgb.edu/dining/green-bay/uwgb-dining-app/

The shipped connection is an official outbound link plus manual reference entry. It is **not** automatic syncing, campus single sign-on, meal-plan payment integration, real-time GPS, ROS control, or an authorized UWGB service. See [docs/CAMPUS_INTEGRATION.md](docs/CAMPUS_INTEGRATION.md) for the handoff contract and external dependencies.

## Verification

`npm test` includes DOM-level bag-to-delivery, reload persistence, and pilot dispatch flows. It also covers private request access, dispatch authorization, invalid requests, complete lifecycle transitions, customer cancellation limits, rate limits, concurrent update conflicts, disabled pilot behavior, and malformed request bodies. `npm run check` checks syntax, referenced elements/assets, and JSON configuration. Real browser layout/interaction QA, a live Redis connection, and an actual Vercel deployment must be verified in the connected environment before campus use.

## Source layout

- `frontend/`: storefront, styles, local SVG illustrations, request UI and shared validation
- `server/`: framework-independent delivery service and Redis adapter
- `api/deliveries.js`: Vercel API entrypoint
- `scripts/`: local server, build, static checks
- `tests/`: Node built-in tests
- `myproject/`: retained original Django scaffold; not used by the new app

Food category photos were created with the built-in image generation tool and are labeled as illustrative, rather than actual Phoenix Club product photography. Five 960 × 640 WebP assets are shared by menu cards and bag thumbnails, with lazy loading and versioned caching. See [image assets and prompts](docs/FOOD_IMAGES.md). No official UWGB logo or claimed customer testimonials are included. Illustrations were created for this project. The repository originally supplied no license; no ownership or license grant is inferred for its existing code.
