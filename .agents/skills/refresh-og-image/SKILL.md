---
name: refresh-og-image
description: Regenerate the portfolio link preview after a change to the preview template or mountain artwork.
---

Requires Firefox and installed npm dependencies. Run from the repository root.

1. Edit `scripts/og-image.html` if the preview layout needs changes.
2. Run `npx astro check && npx astro build`. The renderer reads the mountains
   from `dist/index.html`.
3. Run `./scripts/make-og-image.sh`.
4. Inspect `public/assets/og-image.png` at 1200 × 630 for missing artwork,
   clipped text and broken images. Build again to copy the updated asset into `dist/`.
