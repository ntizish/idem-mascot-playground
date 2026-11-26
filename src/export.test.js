import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "vite";
import { recipeFor, STUDIES, MATERIALS } from "./mascot.js";

let server, makeSvg, textureCuts, layerMaterial;
before(async () => {
  server = await createServer({
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  ({ makeSvg } = await server.ssrLoadModule("/src/export.jsx"));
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
