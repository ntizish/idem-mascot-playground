# idem — Shape studies

A local playground for layered, abstract vector identities for idem subagents.

```sh
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://127.0.0.1:5173). `npm run build` creates a static production build in `dist/`; `npm run preview` serves that build. `npm test` checks reproducibility, palette migration, recipe validation, SVG exports, and the thinking lifecycle, including quick reversals and reduced motion.

## Explore

- 12 curated starting studies and 16 abstract SVG shape types. The moon, plus, and staircase have become fractured Rift, Splice, and Fault forms; rounded fields always carry broken ink rather than a solid fill.
- Seven color stories: The original, Sage & vermilion, Cobalt & citron, and the neon Electric ink, Acid bloom, Laser violet, and Hot signal palettes.
- Seven individual surface treatments: Punctured, Bitmap, Dry ink, Halftone, Overprint, Etched, and Neon edge. Mixed materials assigns a different finish to each layer. Set the overall amount or override a layer’s material. Transparent holes and scratches use seeded vector masks; overprint adds offset colors, and neon edges add a soft glow.
- Multiply, Overlay, Normal, Screen, Darken, and Difference blending, globally or for individual layers.
- The mascot and its background sit inside a circle. Control layer count, spread, overall scale, and texture.
- The optional **Liquid glass** checkbox at the top of Compose preserves a clear, unscaled center and bends the artwork at a curved bezel, with intense RGB dispersion and a fine edge light. Refraction, Dispersion, Bezel width, and Edge light are adjustable. The lens follows the live thinking artwork; SVG and PNG exports carry the optical finish too. Existing studies start with glass off.
- Select any layer on the mascot or in the inspector; change its shape, color, opacity, rotation, scale, position, visibility, and order.
- Static and thinking states. On entry, each layer makes one 100% → 85% → 110% pulse, with a short hold at 85% and a 12 ms stagger. Once the entire entry ripple has reached 110%, one shared clock swaps exactly one layer to a different shape every 40 ms. Shapes retain each layer’s color, position, rotation, material, opacity, and 110% scale. On stop, the clock stops and original vectors settle first. They hold at the current scale for 60 ms, then the staggered spring return to 100% begins. No shapes change during or after the return. Quick reversals continue from the currently displayed scale.
- Adjust the entry duration (220 ms by default), stagger (12 ms), shape-change interval (40 ms), stop beat (60 ms), and return duration (180 ms). The default eleven-layer composition enters thinking in 340 ms.
- Compare the gallery, inspect an expanded mascot, and see 24–72 px and conversation previews.
- Undo/redo, browser-local saved studies, recipe import, and JSON clipboard copy.
- Export transparent static SVG, animated SVG, a 2048 px PNG with the selected circular background and transparent corners, or an editable JSON recipe. PNG exports the static composition. Animated SVG includes the staggered entry and the same one-layer-at-a-time shape sequence using standalone SVG geometry and CSS. The interactive React component uses Web Animations for interruptible entry and return transitions and a shared timer for shape changes.

Space starts or stops thinking; Cmd/Ctrl+Z undoes; Cmd/Ctrl+Shift+Z redoes; Escape closes dialogs. Reduced motion follows the system setting. Earlier recipes migrate to the vivid palettes and new thinking motion while retaining composition edits. No external APIs, accounts, or image services are used. Saved studies are stored only in the current browser; export JSON for a portable copy.

## Sources and implementation

The supplied visual references informed the layered circular composition, translucent overprint, sharp fragments, line work, and ink marks. The artwork is native SVG geometry in `src/Mascot.jsx`, with seeded generation and curated arrangements in `src/mascot.js`. Nothing uses the reference images as raster textures. `src/glass.jsx` generates a Snell-refraction field from a curved bezel cross-section, following [Kube’s refraction walkthrough](https://kube.io/blog/liquid-glass-css-svg/). It applies that field to the live artwork using the own-content technique described by [Aave](https://aave.com/design/building-glass-for-the-web). Wavelength separation and clear-center compositing were informed by [liquid-glass-react](https://github.com/rdev/liquid-glass-react). The displacement field is a compressed 1024px map with a guard band beyond the circle, so the outer rim has no neutral-field discontinuity. Subpixel prefiltering is confined to the bent edge; complementary edge/center coverage is added without an alpha seam. The SVG paths remain editable; the embedded PNG encodes optics rather than a snapshot of the art.

Brand references studied locally:

- `idem-generator`: painting palettes, layered motion experiments, current brand asset loading, Literatura Past, and ABC Areal.
- `idem/apps/ios/specs/design-language.md`: display typography, neutral surfaces, and Azure, Amber, Sage, and Terracotta accents.
- `idem-so` (checked out locally as `idem-landing`): Literatura Past and ABC Areal assets and the restrained editorial style.

The bundled fonts and logo are copied from those existing idem repositories. This is an exploratory web interface; it does not modify any native app or its design foundation.
