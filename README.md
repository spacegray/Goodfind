# Goodfind

[**Try the live demo**](https://goodfind.urbansafariwear.chatgpt.site/)

Goodfind brings product discovery, shopping lists, and outfit styling into one shopping studio.

## Fitting Room Studio: Personalized Outfit Try-On

**See how real retailer pieces could look on you.** Upload a photo and select up to three supported garments or accessories. Goodfind uses the product photos as references and your photo as the starting point. It generates a preview of the selected pieces adapted to your pose and perspective, rather than pasting flat cutouts on top of the image.

[![Goodfind’s Fitting Room Studio switching among four MICAS sample outfits](docs/media/fitting-room-studio.gif)](https://goodfind.urbansafariwear.chatgpt.site/try-on.html)

*Studio walkthrough: four curated looks on fictional sample models.*

[**Explore the Fitting Room**](https://goodfind.urbansafariwear.chatgpt.site/try-on.html) · Sample looks and browser-only 2D try-on are public. AI previews using your own photo are available to invited testers.

### How the try-on works

1. **Choose the pieces and upload a photo.** Start with a curated look or choose individual pieces. Use a well-lit JPG, PNG, or WebP up to 20 MB. For example, show both feet when trying shoes or your face when trying sunglasses.

2. **Generate a preview.** After you give permission and click Generate, the image edit uses your photo for the person and scene and the retailer photos for the selected items. The edit is instructed to match each piece’s cut, color, and texture, then render drape, shadows, and overlap around your pose. It aims to preserve your likeness, body proportions, gender presentation, and the rest of the photo.

3. **Compare, refine, and save.** Toggle between the original and the preview, zoom in, and inspect the product listings. Swap a piece or request a correction to likeness, proportions, framing, or item details. Each edit starts from your original photo, not the previous generation. Save the result to **My Looks** to reopen its outfit selections on the same device.

### Technical specs

- **Browser preprocessing:** The JavaScript frontend checks file type and size, then uses Canvas to resize the photo to at most 1,536 pixels on its longest edge and encode it as JPEG. The photo is sent only after consent and an explicit Generate or Update action.

- **Image editing:** A Cloudflare Worker validates pilot access, consent, and selected catalog IDs, and enforces shared limits through D1. It sends the source photo first and the server-selected product references after it to the OpenAI Images API. It returns one non-cacheable JPEG: 1,024 × 1,536 (portrait), 1,536 × 1,024 (landscape), or 1,024 × 1,024 (square). See the [image-editing pipeline](https://github.com/spacegray/Goodfind/blob/main/server/ai-fitting.mjs).

- **Photo handling:** Goodfind doesn’t save the original photo. If you choose **Save to My Looks**, the browser stores the generated image and selected piece IDs in IndexedDB. The separate 2D mode uses a browser-only overlay and does not upload your photo.

*This is a generative styling preview, not a measurement or fit simulation. Results can vary in garment detail, color, length, and likeness.*

## Features

| Feature | Experience |
| --- | --- |
| **Discover and compare** | Browse real retailer picks and clearly labeled samples in [Closer Look](https://goodfind.urbansafariwear.chatgpt.site/#sample-catalog). Open a product for a larger photo, details, similar finds, and a retailer link. Compare up to three catalog finds. Check sellers for current price and availability. |
| **Mobile browsing** | Search directly from the portrait hero. In Closer Look, one **Filters** panel holds category, store, and sort. Browse eight cards at a time with **Load more**. Returning from a listing restores your filters and the number of cards you loaded. |
| **Gift ideas** | Browse the [Gift Edit](https://goodfind.urbansafariwear.chatgpt.site/#gifts), filter by gifts for men or women, or start with a suggested search. |
| **Shopping lists and search** | Add items one per line, check them off, and save named lists. Accept a text suggestion by tapping it or pressing Tab. **Find matches** looks locally first, then checks previously found listings, then can show Google Shopping results inline if live search is available. |
| **Favorites and outfits** | Save catalog finds and eligible shopping results, group catalog favorites into collections, and put pieces together in the Outfit Board. |
| **Demo cart** | Explore the checkout flow with sample items and $200 in simulated credit. The demo does not process payments or place orders. Retailer picks can be collected separately and opened at the seller. |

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
