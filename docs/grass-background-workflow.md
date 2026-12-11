# ESNTLS Grass Background Workflow

Use this workflow to automatically turn newly uploaded ESNTLS product photos into green grass ecommerce images.

## What Happens

1. A product is added in `admin.html`.
2. The admin saves it to R2 `products.json` with:

```json
"grassBackground": {
  "status": "pending",
  "sourceImage": "https://...",
  "requestedAt": "..."
}
```

3. The GitHub Action `ESNTLS Grass Background Worker` runs every 15 minutes.
4. The worker only selects products with `grassBackground.status` set to `pending`.
5. OpenAI performs a simple grass background swap while preserving the original product, hand, angle, scale, and foreground details.
6. The generated image is uploaded to R2 under `grass-products/`.
7. The product's `images` array is updated so the new grass image becomes the first/main image.
8. The original uploaded image is kept after the grass image.
9. `grassBackground.status` is changed to `done`.

Products posted without choosing the grass swap are saved with `grassBackground.status` set to `skipped`, and the worker never processes them, even with `include_existing`. Their original hero image stays first.

Existing products are not touched unless a manual workflow run uses `include_existing`.

## Required GitHub Secrets

```text
OPENAI_API_KEY
R2_ACCESS_KEY_ID
R2_SECRET_ACCESS_KEY
```

The workflow already sets:

```text
R2_ACCOUNT_ID=2cd63a3dc8a97fd3d54da09e423ab769
R2_BUCKET_NAME=esntls-images
ESNTLS_PRODUCTS_OBJECT_KEY=products.json
```

## Manual Test

Run a safe dry-run locally:

```bash
npm run grass-worker:dry-run -- --limit 1
```

Run a safe dry-run in GitHub Actions:

```text
Actions -> ESNTLS Grass Background Worker -> Run workflow -> dry_run: true
```

For a live manual test, upload one new product in admin first, then run:

```text
limit: 1
dry_run: false
include_existing: false
```

## Brand Background Reference

The workflow now uses this repo image by default:

```text
img/esntls-grass-background.jpg
```

The GitHub Action also sets:

```text
GRASS_BACKGROUND_IMAGE_URL=img/esntls-grass-background.jpg
```

The prompt tells OpenAI to replace only the background with this grass photo, keep the product and any hand unchanged, avoid zooming or restyling, and use only a subtle natural grounding shadow when needed.
