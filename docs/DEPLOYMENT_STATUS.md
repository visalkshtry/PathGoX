# Deployment status

Deployed to Vercel production on November 1, 2026.

- Team: BIS (`bis4`)
- Project: `pathgox-app` (`prj_LnqM5J1tZ9nyFlba0fjB9e4fqJba`)
- Production URL: https://www.pathgo.us
- Deployment URL: https://pathgox-1nufr8bmf-bis4.vercel.app
- Deployment ID: `dpl_A2nZUZjJMyB8eu9vHWezAxCPTWTs`
- Vercel status: `READY`; production domains assigned without alias errors
- Source: 19 application/build files uploaded directly from the local working tree on `main`, based on `d639ac0796a3b1abcbff8c9a4b92b7aa23e48d94`, including price/budget filters, a running bag subtotal, draft recovery, connection retry, compact mobile cards, and the five illustrative food photos
- Runtime: Node.js 22.x, matching local verification
- GitHub push: not performed; this was a direct Vercel deployment
- Static checks: passed
- Backend tests: 13 passed
- Storefront DOM workflow and regression tests: 9 passed
- Production asset graph test: passed (23 total tests)
- Local and Vercel builds: passed
- Browser interaction/layout QA: not run; supported browser tooling unavailable
- Local HTTP verification: home page, stylesheet, app module, menu photo, and delivery configuration API returned 200; new shopping controls, WebP content type, demo configuration, and API no-store header confirmed
- Live HTTP verification: unconfirmed; this session's earlier direct production requests failed with `ECONNRESET`
- Initial production error log scan: no matching error/fatal entries; live application behavior remains unverified
- Log drains: none configured
- Live Redis integration: not exercised
- UWGB/Transact API access: not connected
- Physical robot: not connected

The default remains demo mode. Enabling a supervised pilot requires the server environment in `.env.example` and an operator confirming each request.

The current release adds price/name sorting, a $5-and-under filter, visible bag quantities, a running subtotal, session-scoped checkout drafts, fixed Phoenix Club pickup for menu bags, loading/retry controls, keyboard focus preservation, and recovery from malformed saved history. The mobile introduction is shorter and menu photos use compact cards. Drafts clear on successful submission or through Privacy & data.

HTML and the manifest revalidate. Ten used static assets have content hashes and immutable browser caching. The five 960 × 640 WebP photos total about 289 KB and are shared by menu cards and bag thumbnails with lazy loading. The build test verifies binary photo integrity, image references, and that changing the menu updates both the menu module URL and its importing app URL. See [image assets and generation prompts](FOOD_IMAGES.md).
