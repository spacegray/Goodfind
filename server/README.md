# Inline Google Shopping Light
Goodfind’s Sites Worker serves the established storefront and dispatches `POST /api/shopping-search` only for a user-initiated, unmatched Shopping List search. It calls SerpApi’s `google_shopping_light` engine. If the API is not configured or fails, Goodfind still links to Google Shopping. No test fixtures are used in production.

Keep `SERPAPI_API_KEY` in the hosted Site’s secrets, never in the browser or checkout. Sites applies the migration in `drizzle/` to the `DB` binding. The database keeps only usage dates and counts; it reserves a maximum of eight upstream attempts per UTC day or 200 per UTC calendar month before calling SerpApi. Keep the provider’s own billing and quota settings in mind; shared-account usage is separate. Do not log request payloads or outgoing URLs.

Run `node scripts/build-worker.mjs` and `node --test tests/*` before packaging. The worker artifact embeds the published static routes and assets, with no network asset loader. Smoke test an unmatched list item, a local hit that must not call the provider, and real product cards plus failure behavior on the published Site.

The shared discoveries table stores only cleaned product names, merchant names, canonical listing links, and last-seen dates. It does not store search phrases, visitor data, tracking parameters, photos, prices or raw API responses. Saved finds are served for 30 days; new eligible results remove expired rows and keep the table bounded to 2,500. Search matches saved listings before reserving a live lookup; the main catalog search only reads saved results and never calls SerpApi.

### Fitting Room Studio pilot

Public sample looks and browser-only 2D overlays do not call the image API. Personal AI styling is disabled unless the deployment explicitly sets `AI_FITTING_ENABLED=1`, an approved `AI_FITTING_TEST_EMAILS` allowlist, `Goodfind_Fitting_Studio_API` as a runtime secret, and a D1 `DB` binding. The host must authenticate and supply the identity headers. Do not enable the endpoint on a deployment that lets clients supply those headers directly.

The Worker validates origin, consent, upload constraints and allowed catalog pieces before reserving an attempt. It resolves fixed reference assets and instructions on the server. The production pilot uses a shared quota of ten attempts per UTC day and forty-five per UTC month; failed upstream requests count. The Worker returns a non-cacheable preview and does not store image bytes. OpenAI API data handling applies. Visitors can explicitly download results or save them locally in My Looks.
