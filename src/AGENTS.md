# Gallery

- Render gallery photos with Astro's image pipeline. Keep GPS data out of
  published photo metadata. The gallery layout generates its own link preview.

# Legacy desktop

- ClientRouter swaps page elements. Initialize desktop apps on `astro:page-load`
  on pages that mount the desktop. Abort page-specific document listeners on
  `astro:before-swap`.
- Keep the terminal's static links and no-JS album listing usable. Render photo
  thumbnails in Astro templates so the build can optimize them.
- Keep landscape IDs aligned across `layouts/Layout.astro`, `scripts/scene.ts`,
  `components/SettingsApp.astro`, `components/Backdrop.astro` and the global CSS.
  The layout sets the scene before first paint and reapplies it after swaps.
- Keep season changes in CSS so album clicks work during the fade. Avoid pointer
  parallax because it caused motion sickness.
