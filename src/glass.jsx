import React, { memo } from "react";
import { zlibSync } from "fflate";

// Bezel refraction model: https://kube.io/blog/liquid-glass-css-svg/
// We filter the actual live artwork, following the own-content approach at
// https://aave.com/design/building-glass-for-the-web . No DOM screenshots.
function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function uint32(value) {
  return [
    (value >>> 24) & 255,
    (value >>> 16) & 255,
    (value >>> 8) & 255,
    value & 255,
  ];
}
function chunk(type, data) {
  const name = Array.from(type, (c) => c.charCodeAt(0)),
    body = new Uint8Array([...name, ...data]);
  return [...uint32(data.length), ...body, ...uint32(crc32(body))];
}
function pngUrl(size, raw) {
  const zlib = zlibSync(raw, { level: 6 });
  const png = new Uint8Array([
    137,
    80,
    78,
    71,
    13,
    10,
    26,
    10,
    ...chunk("IHDR", [...uint32(size), ...uint32(size), 8, 6, 0, 0, 0]),
    ...chunk("IDAT", zlib),
    ...chunk("IEND", []),
  ]);
  let binary = "";
  for (let i = 0; i < png.length; i += 8192)
    binary += String.fromCharCode(...png.subarray(i, i + 8192));
  return `data:image/png;base64,${btoa(binary)}`;
}

/** A flat center and a curved squircle cross-section at the bezel. Snell's
 * law converts the surface normal to an inward ray offset at each edge pixel. */
export function bezelDisplacement(inset) {
  if (inset >= 1) return 0;
  // Round the near-vertical tangent over the outer 3.5% of the bezel.
  // An almost infinite slope otherwise folds tiny ink marks into aliasing rings.
  const t = Math.min(1, Math.hypot(Math.max(0, inset), 0.035)),
    q = 1 - t,
    term = 1 - q ** 4;
  const height = term ** 0.25,
    slope = q ** 3 / term ** 0.75,
    length = Math.hypot(slope, 1);
  const nx = slope / length,
    nz = 1 / length,
    eta = 1 / 1.5;
  const coefficient = Math.sqrt(1 - eta * eta * (1 - nz * nz)) - eta * nz;
  const rx = -coefficient * nx,
    rz = -eta - coefficient * nz;
  return Math.abs(rx / rz) * (0.75 + 0.25 * height);
}
const maps = new Map();
export function glassDisplacementMap(bezel = 32) {
  const key = Math.round(bezel);
  if (maps.has(key)) return maps.get(key);
  // Cover the entire 400-unit artwork, including a guard band beyond the
  // 176-unit clip. A neutral map outside the rim introduces a discontinuity
  // that interpolation turns into a broken ring.
  const size = 1024,
    raw = new Uint8Array(size * (size * 4 + 1)),
    width = key / 100;
  let at = 0;
  for (let y = 0; y < size; y++) {
    raw[at++] = 0;
    for (let x = 0; x < size; x++) {
      const u = (x + 0.5 - size / 2) / (size * 176 / 400),
        v = (y + 0.5 - size / 2) / (size * 176 / 400),
        radius = Math.hypot(u, v);
      const inset = (1 - radius) / width;
      const bend = inset < 1 ? bezelDisplacement(inset) : 0;
      const dx = radius ? -(u / radius) * bend : 0,
        dy = radius ? -(v / radius) * bend : 0;
      raw[at++] = Math.round(128 + dx * 127);
      raw[at++] = Math.round(128 + dy * 127);
      raw[at++] = Math.round(Math.min(1, bend) * 255);
      raw[at++] = 255;
    }
  }
  const map = pngUrl(size, raw);
  maps.set(key, map);
  if (maps.size > 8) maps.delete(maps.keys().next().value);
  return map;
}

const CHANNELS = {
  red: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 1",
  green: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1",
  blue: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 0 1",
};
const ALPHA_AS_GRAY = "0 0 0 1 0  0 0 0 1 0  0 0 0 1 0  0 0 0 0 1";
function Refract({ channel, scale }) {
  return (
    <>
      <feDisplacementMap
        in="lens-source"
        in2="lens-map"
        scale={scale}
        xChannelSelector="R"
        yChannelSelector="G"
        result={`${channel}-shifted`}
      />
      {/* 128 is the PNG neutral, whereas the SVG formula uses exactly 0.5. */}
      <feOffset
        in={`${channel}-shifted`}
        dx={scale / 510}
        dy={scale / 510}
        result={`${channel}-lens`}
      />
    </>
  );
}
export const GlassDefs = memo(function GlassDefs({ uid, recipe }) {
  const strength = recipe.glassRefraction * 1.1,
    chroma = recipe.glassDispersion / 100,
    shine = recipe.glassShine / 100;
  const split = recipe.glassDispersion > 0;
  return (
    <>
      <filter
        id={`${uid}-glass-lens`}
        filterUnits="userSpaceOnUse"
        primitiveUnits="userSpaceOnUse"
        x="24"
        y="24"
        width="352"
        height="352"
        colorInterpolationFilters="sRGB"
      >
        <feImage
          href={glassDisplacementMap(recipe.glassBezel)}
          x="0"
          y="0"
          width="400"
          height="400"
          preserveAspectRatio="none"
          result="raw-lens-map"
        />
        {/* Smooth the field and prefilter subpixel ink before strong
        minification at the bezel. Only the bent edge uses these samples;
        the center is composited directly from the untouched vectors. */}
        <feGaussianBlur in="raw-lens-map" stdDeviation="0.55" result="lens-map" />
        <feGaussianBlur in="SourceGraphic" stdDeviation="0.35" result="lens-source" />
        <Refract channel="green" scale={strength} />
        {split && (
          <>
            <Refract channel="red" scale={strength * (1 + chroma)} />
            <Refract channel="blue" scale={strength * (1 - chroma)} />
            {["red", "green", "blue"].map((channel) => (
              <feColorMatrix
                key={channel}
                in={`${channel}-lens`}
                type="matrix"
                values={CHANNELS[channel]}
                result={`${channel}-channel`}
              />
            ))}
            <feBlend
              in="red-channel"
              in2="green-channel"
              mode="screen"
              result="red-green"
            />
            <feBlend
              in="red-green"
              in2="blue-channel"
              mode="screen"
              result="dispersed-color"
            />
            {/* Max channel coverage retains chromatic fringes outside the green
            sample without making overlapping translucent ink more opaque. */}
            {["red", "green", "blue"].map((channel) => (
              <feColorMatrix
                key={channel}
                in={`${channel}-lens`}
                type="matrix"
                values={ALPHA_AS_GRAY}
                result={`${channel}-coverage`}
              />
            ))}
            <feBlend
              in="red-coverage"
              in2="green-coverage"
              mode="lighten"
              result="rg-coverage"
            />
            <feBlend
              in="rg-coverage"
              in2="blue-coverage"
              mode="lighten"
              result="rgb-coverage"
            />
            <feColorMatrix
              in="rgb-coverage"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"
              result="spectral-alpha"
            />
            <feComposite
              in="dispersed-color"
              in2="spectral-alpha"
              operator="in"
              result="spectral-lens"
            />
          </>
        )}
        <feColorMatrix
          in="lens-map"
          type="matrix"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 4 0 0"
          result="bezel-mask"
        />
        <feGaussianBlur
          in={split ? "spectral-lens" : "green-lens"}
          stdDeviation="0.3"
          result="antialiased-lens"
        />
        <feComposite
          in="antialiased-lens"
          in2="bezel-mask"
          operator="in"
          result="bent-edge"
        />
        <feComposite
          in="SourceGraphic"
          in2="bezel-mask"
          operator="out"
          result="untouched-center"
        />
        {/* Complementary weighted samples must add. Source-over reduces alpha
        at the blend boundary and creates a visible translucent seam. */}
        <feComposite in="bent-edge" in2="untouched-center" operator="arithmetic" k2="1" k3="1" />
      </filter>
      <linearGradient id={`${uid}-glass-edge`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fff" stopOpacity={shine * 0.85} />
        <stop offset=".28" stopColor="#fff" stopOpacity={shine * 0.12} />
        <stop offset=".65" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#fff" stopOpacity={shine * 0.55} />
      </linearGradient>
    </>
  );
});
export function GlassSurface({ uid }) {
  return (
    <g data-glass="surface" pointerEvents="none">
      <circle
        cx="200"
        cy="200"
        r="175.5"
        fill="none"
        stroke={`url(#${uid}-glass-edge)`}
        strokeWidth=".85"
      />
    </g>
  );
}
