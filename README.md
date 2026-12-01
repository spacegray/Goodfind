# Goodfind

[**Try the live demo**](https://goodfind-shopping-studio.urbansafariwear.chatgpt.site/)

Goodfind is a shopping studio for finding things you’ll actually use and wear. Browse thoughtfully curated products, organize what you’re looking for, and see how pieces work together before you buy. It’s a work in progress. Check back soon.

![Goodfind editorial artwork](dist/assets/goodfind-editorial-wide.jpg)

## What you can try

| Feature | What’s working |
| --- | --- |
| **Discover and compare** | Browse real retailer picks and clearly labeled samples in [Closer Look](https://goodfind-shopping-studio.urbansafariwear.chatgpt.site/#sample-catalog). Open a product for a larger photo, details, similar finds, and a retailer link. Compare up to three catalog finds. Check sellers for current price and availability. |
| **Mobile browsing** | Search directly from the portrait hero. In Closer Look, one **Filters** panel holds category, store, and sort. Browse eight cards at a time with **Load more**. Returning from a listing restores your filters and the number of cards you loaded. |
| **Gift ideas** | Browse the [Gift Edit](https://goodfind-shopping-studio.urbansafariwear.chatgpt.site/#gifts), filter by gifts for men or women, or start with a suggested search. |
| **Shopping lists and search** | Add items one per line, check them off, and save named lists. Accept a text suggestion by tapping it or pressing Tab. **Find matches** looks locally first, then checks previously found listings, then can show Google Shopping results inline if live search is available. |
| **Favorites and outfits** | Save catalog finds and eligible shopping results, group catalog favorites into collections, and put pieces together in the outfit studio. |
| **Fitting room preview** | Use the [photo guide](https://goodfind-shopping-studio.urbansafariwear.chatgpt.site/photo-guide.html), then try a 2D overlay in the [fitting room](https://goodfind-shopping-studio.urbansafariwear.chatgpt.site/try-on.html). The BAGGU Fig Crescent Bag has a supported listing overlay. Other wearables can use a transparent PNG or WebP that you supply. Photos stay in the current tab. This does not estimate fit or sizing. |
| **Demo cart** | Add clearly marked sample items and check out with $200 in simulated credit. No payment, order, or fulfillment occurs. Real retailer listings go to the seller. |

## How it’s built

- **Frontend:** responsive HTML, CSS, and JavaScript. Lists, favorites, collections, preferences, outfits, and demo-cart state stay in this browser. There is no account sync.
- **Catalog:** hand-curated retailer products and demo samples. `catalog/retailer-edit.json` is the source for generated retailer data. Keep stable product IDs and a distinct listing photo for each new item.
- **Search:** a Cloudflare Worker serves the site and its search endpoints. The main search checks the curated and saved catalogs. An explicit unmatched **My List** lookup can use SerpApi’s Google Shopping Light results when configured and within the app limits.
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
- A more faithful photo try-on, with a separate optional stylist opinion and no sizing promises.
- An in-store mobile workflow to scan an item and preview it before buying.

## Release

This branch documents the published **Sites v25** release (December 1, 2026), from source commit `4572b41f4c9676d32accebddbd0996e63bcba46c`. The existing Python edition remains on `main`.
