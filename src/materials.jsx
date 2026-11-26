import React, { memo } from "react";
import { random, MATERIALS, PALETTES } from "./mascot.js";

export function layerMaterial(recipe, layer, index) {
  if (layer.material && layer.material !== "inherit") return layer.material;
  return recipe.material === "Mixed"
    ? MATERIALS[index % MATERIALS.length]
    : recipe.material || "Punctured";
}
const n = (value) => Math.round(value * 100) / 100;
function hole(x, y, r) {
  return `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
}
function pixel(x, y, size) {
  return `M${n(x)} ${n(y)}h${n(size)}v${n(size)}h${n(-size)}Z`;
}

/** Real transparent gaps in each layer, rather than a noise image on the disc.
 * A single compound path keeps even a dense print texture inexpensive in the DOM. */
export function textureCuts(material, intensity, seed, small = false) {
  const r = random(seed + 137),
    amount = Math.max(0.2, intensity / 100),
    cuts = [];
  if (material === "Bitmap" || material === "Halftone") {
    const step = small ? 14 : 8;
    for (let y = -176, row = 0; y < 176; y += step, row++)
      for (let x = -176; x < 176; x += step) {
        if (r() > (material === "Bitmap" ? 0.2 + amount * 0.65 : 0.86))
          continue;
        cuts.push(
          material === "Bitmap"
            ? pixel(x + (r() - 0.5) * 1.2, y, step * (0.36 + amount * 0.45))
            : hole(x + ((row % 2) * step) / 2, y, step * (0.12 + amount * 0.2)),
        );
      }
  } else if (material === "Dry ink" || material === "Etched") {
    const count = small ? 60 : Math.round(95 + amount * 110);
    for (let i = 0; i < count; i++) {
      const x = -185 + r() * 290,
        y = -176 + r() * 352,
        length = 12 + r() * (material === "Etched" ? 130 : 88),
        thickness = 0.3 + r() * (0.7 + amount * 1.5),
        rise = (material === "Etched" ? 0.1 : 0.025) * length;
      cuts.push(
        `M${n(x)} ${n(y)}l${n(length)} ${n(-rise)}v${n(thickness)}l${n(-length)} ${n(rise)}Z`,
      );
    }
  }
  // All finishes include broken ink, so a rounded field can never become a plain disc.
  const count = Math.round((small ? 70 : 240) + amount * (small ? 80 : 340));
  for (let i = 0; i < count; i++) {
    const x = -178 + r() * 356,
      y = -178 + r() * 356;
    const radius =
      i % 43 === 0
        ? 3.5 + r() * 4.5
        : 0.45 + Math.pow(r(), 2) * (1.6 + amount * 4.6);
    cuts.push(hole(x, y, radius));
  }
  return cuts.join("");
}

export const MaterialDefs = memo(function MaterialDefs({
  id,
  material,
  intensity,
  seed,
  color,
  small,
}) {
  return (
    <>
      <mask
        id={`${id}-cut`}
        maskUnits="userSpaceOnUse"
        maskContentUnits="userSpaceOnUse"
        x="-210"
        y="-210"
        width="420"
        height="420"
        style={{ maskType: "luminance" }}
      >
        <rect x="-210" y="-210" width="420" height="420" fill="white" />
        <path d={textureCuts(material, intensity, seed, small)} fill="black" />
      </mask>
      {material === "Neon edge" && (
        <filter
          id={`${id}-glow`}
          x="-25%"
          y="-25%"
          width="150%"
          height="150%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation={small ? 1 : 1 + intensity / 25} />
          <feComponentTransfer>
            <feFuncA type="linear" slope="1.6" />
          </feComponentTransfer>
        </filter>
      )}
    </>
  );
});

export function MaterialInk({
  id,
  material,
  intensity,
  recipe,
  index,
  color,
  children,
  onClick,
}) {
  const palette = PALETTES[recipe.palette].colors,
    echo = palette[(index + 2) % palette.length];
  return (
    <g
      className="layer-ink"
      data-material={material}
      mask={`url(#${id}-cut)`}
      fill={color}
      color={color}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : undefined }}
    >
      {material === "Overprint" && (
        <>
          <use
            href={`#${id}-source`}
            transform="translate(-4 2)"
            fill={echo}
            color={echo}
            opacity={0.35 + intensity / 200}
          />
          <use
            href={`#${id}-source`}
            transform="translate(3 -2)"
            fill={palette[(index + 4) % 6]}
            color={palette[(index + 4) % 6]}
            opacity=".4"
          />
        </>
      )}
      {material === "Neon edge" && (
        <use href={`#${id}-source`} filter={`url(#${id}-glow)`} opacity=".85" />
      )}
      <g id={`${id}-source`}>{children}</g>
    </g>
  );
}
