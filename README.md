# Goodfind

[**Try the live demo**](https://goodfind.urbansafariwear.chatgpt.site/)

Goodfind is a shopping studio for discovering products, organizing shopping lists, and styling pieces together before you buy. The project is in active development. Check back for new features.

![Goodfind editorial artwork](dist/assets/goodfind-editorial-wide.jpg)

## Features

| Feature | Experience |
| --- | --- |
| **Discover and compare** | Browse real retailer picks and clearly labeled samples in [Closer Look](https://goodfind.urbansafariwear.chatgpt.site/#sample-catalog). Open a product for a larger photo, details, similar finds, and a retailer link. Compare up to three catalog finds. Check sellers for current price and availability. |
| **Mobile browsing** | Search directly from the portrait hero. In Closer Look, one **Filters** panel holds category, store, and sort. Browse eight cards at a time with **Load more**. Returning from a listing restores your filters and the number of cards you loaded. |
| **Gift ideas** | Browse the [Gift Edit](https://goodfind.urbansafariwear.chatgpt.site/#gifts), filter by gifts for men or women, or start with a suggested search. |
| **Shopping lists and search** | Add items one per line, check them off, and save named lists. Accept a text suggestion by tapping it or pressing Tab. **Find matches** looks locally first, then checks previously found listings, then can show Google Shopping results inline if live search is available. |
| **Favorites and outfits** | Save catalog finds and eligible shopping results, group catalog favorites into collections, and put pieces together in the Outfit Board. |
| **Fitting Room Studio** | Explore shoppable MICAS and Quince looks on sample models, open product references, or try a private browser-only 2D overlay. An opt-in pilot supports personalized AI styling previews. |
| **Demo cart** | Explore the checkout flow with sample items and $200 in simulated credit. The demo does not process payments or place orders. Retailer picks can be collected separately and opened at the seller. |

## Fitting Room Studio

[Explore the studio](https://goodfind.urbansafariwear.chatgpt.site/try-on.html)

- **Start with an outfit or one piece.** Browse curated looks built from real retailer listings. Explore exact product references and add pieces to Favorites or the retailer cart.
- **Make it your own.** In the private pilot, select up to three supported pieces and use a photo you have permission to edit. The browser checks the photo first. After consent and an explicit request, the Worker sends the photo and fixed catalog references to the OpenAI Images API. Updating or correcting a preview starts from the original photo, not the previous AI output.
- **Compare, zoom and save.** Toggle between the preview and your original, zoom in on details, shop the pieces, and download or explicitly save the result to **My Looks**. Saved results use IndexedDB on the current device; Goodfind doesn’t store the original or sync the gallery.
- **Try it without AI.** The browser-only 2D fallback overlays a supported cutout or one you supply without uploading your photo. AI and 2D previews are styling aids, not sizing, fit, color, or garment-length guarantees.

## Architecture

- **Frontend:** responsive HTML, CSS, and JavaScript. Lists, favorites, collections, preferences, outfits, and demo-cart state stay in this browser. There is no account sync.
- **Catalog:** hand-curated retailer products and demo samples. `catalog/retailer-edit.json` is the source for generated retailer data. Keep stable product IDs and a distinct listing photo for each new item.
- **Search:** a Cloudflare Worker serves the site and its search endpoints. The main search checks the curated and saved catalogs. An explicit unmatched **My List** lookup can use SerpApi’s Google Shopping Light results when configured and within the app limits.
- **Try-on pipeline:** the browser checks and prepares the photo. The Worker validates pilot access, explicit consent and allowlisted pieces, enforces a D1-backed usage cap, and returns a non-cacheable image.
- **Storage:** Cloudflare D1 and SQL migrations. `shopping_budget` tracks daily and monthly upstream usage. `discovered_products` stores the product title, store, canonical link, and last-seen time for up to 30 days. It doesn’t store search phrases, visitor IDs, or snapshots of prices and photos.

## Development

From this branch’s root, with Node.js:

```sh
node scripts/build-retailer-edit.cjs --check
node --test tests/*
node scripts/build-worker.mjs
```

After editing the retailer catalog, run `node scripts/build-retailer-edit.cjs` to regenerate its data. The Worker build goes to `dist/server/index.js`. For an independent deployment, use your own hosting project, apply `drizzle/` migrations to a D1 database bound as `DB`, and set `SERPAPI_API_KEY` as a runtime secret if you want live search. Never put a key in Git or the browser. See [server notes](server/README.md) for search limits and behavior.

## Roadmap

- A digital closet and recommendations that show what goes with an item, not just what looks like it.
- More photo-guidance and comparison options for the Fitting Room Studio.
- An in-store mobile workflow to scan an item and preview it before buying.

## Release

The public Goodfind site runs the Fitting Room Studio release. This repository also includes the follow-up men’s studio layout and saved-look refinements. Personal-photo generation remains a private pilot.
