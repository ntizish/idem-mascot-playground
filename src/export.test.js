import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { inflateSync } from "node:zlib";
import { spawnSync } from "node:child_process";
import { createServer } from "vite";
import { recipeFor, STUDIES, MATERIALS } from "./mascot.js";

let server,
  makeSvg,
  textureCuts,
  layerMaterial,
  glassDisplacementMap,
  bezelDisplacement;
before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  ({ makeSvg } = await server.ssrLoadModule("/src/export.jsx"));
  ({ glassDisplacementMap, bezelDisplacement } =
    await server.ssrLoadModule("/src/glass.jsx"));
  ({ textureCuts, layerMaterial } =
    await server.ssrLoadModule("/src/materials.jsx"));
});
after(async () => {
  await server?.close();
});

test("all exported studies are standalone, well-formed SVG documents", () => {
  for (const study of STUDIES) {
    const svg = makeSvg(recipeFor(study));
    assert.match(svg, /width="1024" height="1024"/);
    assert.match(svg, /xmlns="http:\/\/www.w3.org\/2000\/svg"/);
    assert.match(svg, /data-state="idle"/);
    assert.match(svg, /viewBox="24 24 352 352"/);
    assert.match(svg, /data-live-motion="false"/);
    assert.match(svg, /clip-path="url\(#idem-export-clip\)"/);
    assert.doesNotMatch(svg, /<script|<image|https?:\/\/(?!www.w3.org)/);
    const check = spawnSync("/usr/bin/xmllint", ["--noout", "-"], {
      input: svg,
      encoding: "utf8",
    });
    if (check.error?.code === "ENOENT") continue;
    assert.equal(check.status, 0, `${study.name}: ${check.stderr}`);
  }
});
test("animation and per-layer edits survive SVG export", () => {
  const recipe = recipeFor();
  recipe.pulseDuration = 240;
  recipe.layerDelay = 14;
  recipe.shapeInterval = 40;
  recipe.blend = "overlay";
  recipe.layers[0].visible = false;
  recipe.layers[1].color = "#123456";
  recipe.layers[1].opacity = 0.25;
  recipe.layers[1].blend = "screen";
  const svg = makeSvg(recipe, "thinking");
  assert.match(svg, /data-state="thinking"/);
  assert.match(svg, /@keyframes thinking-shape/);
  assert.doesNotMatch(svg, /thinking-flicker/);
  assert.match(svg, /<use href="#idem-export-shape-/);
  for (const match of svg.matchAll(/<use href="#([^"]+)"/g)) {
    assert.ok(
      svg.includes(`id="${match[1]}"`),
      `Missing vector definition: ${match[1]}`,
    );
  }
  assert.equal(
    (svg.match(/class="shape-step"/g) || []).length,
    (recipe.layers.length - 1) * 16,
  );
  assert.match(svg, /--pulse-duration:240ms/);
  assert.match(svg, /--layer-delay:14ms/);
  assert.doesNotMatch(
    svg,
    /@keyframes drift|@keyframes revolve|@keyframes breathe|@keyframes shuffle/,
  );
  assert.match(svg, /mix-blend-mode:overlay/);
  assert.match(svg, /mix-blend-mode:screen/);
  assert.match(svg, /fill="#123456"/);
  assert.match(svg, /opacity="0.25"/);
  assert.equal(
    (svg.match(/class="layer-pulse"/g) || []).length,
    recipe.layers.length - 1,
  );
  assert.match(svg, /clip-path=/);
});

test("animated SVG schedules shape changes after the last pulse, one layer per interval", () => {
  const recipe = recipeFor(),
    svg = makeSvg(recipe, "thinking");
  const delays = [...svg.matchAll(/--first-shape-delay:([\d.]+)ms/g)].map(
    (match) => Number(match[1]),
  );
  const ready =
    recipe.pulseDuration + (recipe.layers.length - 1) * recipe.layerDelay;
  assert.deepEqual(
    delays,
    recipe.layers.map((_, i) => ready + i * recipe.shapeInterval),
  );
  assert.doesNotMatch(svg, /@keyframes[^}]*opacity/);
});

test("every surface uses real per-vector transparent cuts, including at the minimum amount", () => {
  for (const material of MATERIALS) {
    const recipe = recipeFor();
    recipe.material = material;
    recipe.materialIntensity = 20;
    recipe.layers = [{ ...recipe.layers[0], shape: "Field" }];
    const svg = makeSvg(recipe);
    assert.ok(svg.includes(`data-material="${material}"`));
    assert.match(svg, /mask="url\(#idem-export-material-0-cut\)"/);
    assert.match(svg, /<mask[^>]+maskUnits="userSpaceOnUse"/);
    assert.match(svg, /fill="white"/);
    assert.match(svg, /fill="black"/);
    assert.doesNotMatch(svg, /<image|data:image/);
    if (material === "Neon edge") assert.match(svg, /<feGaussianBlur/);
  }
});

test("individual textures are reproducible, seed-specific, and retained in editable recipes", () => {
  for (const material of MATERIALS) {
    const cuts = textureCuts(material, 70, 8217);
    assert.equal(cuts, textureCuts(material, 70, 8217));
    assert.notEqual(cuts, textureCuts(material, 70, 8218));
    assert.notEqual(cuts, textureCuts(material, 20, 8217));
    assert.ok(
      cuts.length > 1000,
      "every finish must visibly break up a filled shape",
    );
  }
  const recipe = recipeFor();
  recipe.layers[0].material = "Bitmap";
  assert.equal(layerMaterial(recipe, recipe.layers[0], 0), "Bitmap");
  recipe.material = "Etched";
  assert.equal(layerMaterial(recipe, recipe.layers[1], 1), "Etched");
  recipe.material = "Mixed";
  assert.equal(layerMaterial(recipe, recipe.layers[1], 1), "Bitmap");
  assert.deepEqual(
    JSON.parse(JSON.stringify(recipe)).layers[0],
    recipe.layers[0],
  );
});

test("the spherical lens map is a valid self-contained PNG with independent horizontal and vertical refraction", () => {
  const map = glassDisplacementMap();
  assert.equal(map, glassDisplacementMap());
  const png = Buffer.from(map.split(",")[1], "base64");
  assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const width = png.readUInt32BE(16),
    height = png.readUInt32BE(20);
  assert.equal(width, 1024);
  assert.equal(height, 1024);
  const chunks = [];
  for (let at = 8; at < png.length; ) {
    const length = png.readUInt32BE(at),
      type = png.toString("ascii", at + 4, at + 8);
    if (type === "IDAT") chunks.push(png.subarray(at + 8, at + 8 + length));
    at += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(chunks)),
    pixel = (x, y) =>
      raw.subarray(
        y * (width * 4 + 1) + 1 + x * 4,
        y * (width * 4 + 1) + 1 + x * 4 + 4,
      );
  assert.equal(raw.length, height * (width * 4 + 1));
  const center = width / 2;
  assert.ok(pixel(80, center)[0] > 128);
  assert.ok(pixel(width - 81, center)[0] < 128);
  assert.ok(pixel(center, 80)[1] > 128);
  assert.ok(pixel(center, width - 81)[1] < 128);
  for (const [x, y] of [[center, center], [300, center], [center, 300], [724, center], [center, 724]])
    assert.deepEqual([...pixel(x, y)], [128, 128, 0, 255],
      "the flat middle must remain neutral, without dome shading or magnification");
  // Crossing the visible circle must not reset a strong displacement to zero.
  // That one-pixel discontinuity caused the broken, pixelated outer ring.
  const rim = Math.round(center + width * 176 / 400);
  for (let x = rim - 2; x <= rim + 2; x++) {
    assert.ok(pixel(x, center)[0] < 60);
    assert.ok(Math.abs(pixel(x, center)[0] - pixel(x - 1, center)[0]) <= 2);
  }
  assert.ok(png.length < 400_000, "high resolution map must stay compressed for live previews and exports");
  assert.notEqual(glassDisplacementMap(20), glassDisplacementMap(40));
  assert.equal(bezelDisplacement(1), 0);
  assert.ok(bezelDisplacement(0.05) > bezelDisplacement(0.5));
});

test("liquid glass applies strong spectral edge refraction while preserving the clear center and editable artwork", () => {
  const recipe = recipeFor(),
    plain = makeSvg(recipe);
  recipe.glass = true;
  const svg = makeSvg(recipe, "thinking");
  assert.match(svg, /data-glass="true"/);
  assert.match(svg, /filter="url\(#idem-export-glass-lens\)"/);
  assert.equal((svg.match(/<feDisplacementMap/g) || []).length, 3);
  assert.match(svg, /<feImage href="data:image\/png;base64,/);
  assert.match(svg, /data-glass="surface" pointer-events="none"/);
  assert.match(
    svg,
    /<feComposite in="dispersed-color" in2="spectral-alpha" operator="in"/,
  );
  assert.equal(
    (svg.match(/class="layer-pulse"/g) || []).length,
    (plain.match(/class="layer-pulse"/g) || []).length,
  );
  assert.match(svg, /@keyframes thinking-shape/);
  assert.match(svg, /result="rgb-coverage"/);
  assert.match(
    svg,
    /in="SourceGraphic" in2="bezel-mask" operator="out" result="untouched-center"/,
  );
  assert.match(svg, /<feOffset/);
  assert.match(svg, /in="SourceGraphic" stdDeviation="0.35" result="lens-source"/);
  assert.match(svg, /in="bent-edge" in2="untouched-center" operator="arithmetic" k2="1" k3="1"/);
  assert.doesNotMatch(
    svg,
    /glass-body|glass-shade|glass-caustic|glass-reflection|scale\(\.88\)/,
    "a plastic dome, highlight blob, and shrunken artwork must not return",
  );
  const check = spawnSync("/usr/bin/xmllint", ["--noout", "-"], {
    input: svg,
    encoding: "utf8",
  });
  if (!check.error) assert.equal(check.status, 0, check.stderr);
});

test("disabling glass removes the optical map and zero dispersion uses a single lens pass", () => {
  const recipe = recipeFor();
  assert.doesNotMatch(
    makeSvg(recipe),
    /<feDisplacementMap|data:image\/png|data-glass="surface"/,
  );
  recipe.glass = true;
  recipe.glassDispersion = 0;
  const svg = makeSvg(recipe);
  assert.equal((svg.match(/<feDisplacementMap/g) || []).length, 1);
  assert.doesNotMatch(svg, /result="red-channel"/);
});
