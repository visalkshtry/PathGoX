# Deployment status

Deployed the mobile layout update to Vercel production on November 11, 2026.

- Team: BIS (`bis4`)
- Project: `pathgox-app` (`prj_LnqM5J1tZ9nyFlba0fjB9e4fqJba`)
- Production URL: https://www.pathgo.us
- Deployment URL: https://pathgox-2ku9yxhh6-bis4.vercel.app
- Deployment ID: `dpl_1JeSUxAH4yJWwSg4gGtmxGkTQ8MY`
- Vercel status: `READY`; all four existing production domains assigned without alias errors
- Source: 19 application/build files uploaded directly from the local working tree on `main`, based on `44fe7563249c273db124a801815e30a35e0f47cb`, including the mobile HTML/CSS changes
- GitHub push: not performed; this was a direct Vercel deployment
- Static checks and `git diff --check`: passed
- Backend tests: 13 passed
- Storefront DOM workflow and regression tests: 9 passed
- Production asset graph test: passed (23 total tests)
- Local and Vercel production builds: passed; matching stylesheet hash `73b3410a530e`
- Local HTTP verification: home page, stylesheet, app module, menu photo, and delivery configuration API returned 200
- Live HTTP verification through the Vercel connector: production home page, stylesheet, and delivery configuration API returned 200; live CSS exactly matches the updated source, mobile viewport settings are present, and configuration reports demo mode with `Cache-Control: no-store`
- Visual browser/device QA: not run; the connected browser inventory is empty. DOM tests do not establish real browser layout, safe-area rendering, or on-screen keyboard behavior.
- Live Redis integration: not exercised
- UWGB/Transact API access: not connected
- Physical robot: not connected

The mobile update adds safe-area spacing for notched phones, a layout breakpoint at 760px, equal navigation columns, full-width hero actions, smaller menu-card photos, readable supporting text, stacked sorting controls on narrow phones, and larger footer tap targets. Checkout and tracking use scrollable phone sheets with a sticky close header. Landscape screens release the sticky site header and keep dialogs within the available viewport. Existing 16px form inputs avoid focus zoom on iOS; the viewport requests content resizing for supported on-screen keyboards.

The default remains demo mode. Enabling a supervised pilot requires the server environment in `.env.example` and an operator confirming each request.

HTML and the manifest revalidate. Ten used static assets have content hashes and immutable browser caching. The build test verifies binary photo integrity, image references, and that changing the menu updates both the menu module URL and its importing app URL. See [image assets and generation prompts](FOOD_IMAGES.md).
