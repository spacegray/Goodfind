# Inline Google Shopping Light
Goodfind’s Sites Worker serves the established storefront and dispatches `POST /api/shopping-search` only for a user-initiated, unmatched Shopping List search. It calls SerpApi’s `google_shopping_light` engine. If the API is not configured or fails, Goodfind still links to Google Shopping. No test fixtures are used in production.

Keep `SERPAPI_API_KEY` in the hosted Site’s secrets, never in the browser or checkout. Sites applies the migration in `drizzle/` to the `DB` binding. The database keeps only usage dates and counts; it reserves a maximum of eight upstream attempts per UTC day or 200 per UTC calendar month before calling SerpApi. Keep the provider’s own billing and quota settings in mind; shared-account usage is separate. Do not log request payloads or outgoing URLs.

Run `node scripts/build-worker.mjs` and `node --test tests/*` before packaging. The worker artifact embeds the published static routes and assets, with no network asset loader. Smoke test an unmatched list item, a local hit that must not call the provider, and real product cards plus failure behavior on the published Site.

The shared discoveries table stores only cleaned product names, merchant names, canonical listing links, and last-seen dates. It does not store search phrases, visitor data, tracking parameters, photos, prices or raw API responses. Saved finds are served for 30 days; new eligible results remove expired rows and keep the table bounded to 2,500. Search matches saved listings before reserving a live lookup; the main catalog search only reads saved results and never calls SerpApi.

### AI fitting pilot

The public BAGGU sample compares two static images; it never sends a photo or makes a paid call. The separate live editing route defaults off. Enable only after provider approval, owner consent and a billing cap, with protected runtime values `AI_FITTING_ENABLED=1`, `AI_FITTING_TEST_EMAILS` (allowlisted ChatGPT sign-in emails) and `Goodfind_Fitting_Studio_API`. Requires the existing D1 binding. Test sign-in and confirm forged or unsigned identities are rejected by the live hosting ingress before enabling. The cap is global: ten attempts per UTC day, forty-five per UTC month. Failed upstream calls count as attempts. Goodfind does not store photo bytes or results; OpenAI API data handling applies. This route is not a fit or sizing predictor.

Clothing is limited to the reviewed Quince Wine Tasting Red midi skirt; `AI_FITTING_SKIRT=1` enables it under the existing owner-only gate and shared caps. The server chooses the fixed listing reference and garment-specific edit, never a client-provided reference URL.

The skirt + Kaia pair uses the original portrait plus two fixed references when enabled by `AI_FITTING_LOOK=1`. It uses the same owner consent and quota. My Outfits retains generated JPEGs only after explicit save, using browser IndexedDB; no accounts sync or server-side image retention.
