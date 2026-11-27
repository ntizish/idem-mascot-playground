import test from "node:test";
import assert from "node:assert/strict";
import {
  makeLayers,
  recipeFor,
  validateRecipe,
  STUDIES,
  PALETTES,
  SHAPES,
  migrateRecipe,
  MATERIALS,
} from "./mascot.js";

test("a saved seed regenerates the same composition, including palette and transforms", () => {
  assert.deepEqual(makeLayers(8217, 11, 0), makeLayers(8217, 11, 0));
  assert.notDeepEqual(makeLayers(8217, 11, 0), makeLayers(8218, 11, 0));
  const a = makeLayers(8217, 11, 0),
    b = makeLayers(8217, 11, 1);
  assert.deepEqual(
    a.map(({ color, ...rest }) => rest),
    b.map(({ color, ...rest }) => rest),
  );
  assert.equal(b[0].color, PALETTES[1].colors[0]);
});
test("every curated study survives export and import without losing settings", () => {
  for (const study of STUDIES) {
    const recipe = recipeFor(study),
      roundTrip = JSON.parse(JSON.stringify(recipe));
    assert.ok(validateRecipe(roundTrip), study.name);
    assert.deepEqual(roundTrip, recipe);
    assert.equal(new Set(recipe.layers.map((l) => l.id)).size, study.count);
  }
  const used = new Set(
    STUDIES.flatMap((s) => recipeFor(s).layers.map((l) => l.shape)),
  );
  assert.equal(
    used.size,
    SHAPES.length,
    "the gallery should expose the whole shape library",
  );
});
test("recipe import rejects malformed and unbounded settings", () => {
  const base = recipeFor();
  for (const patch of [
    { version: 7 },
    { name: [] },
    { seed: NaN },
    { palette: 99 },
    { layers: [] },
    { layers: Array(25).fill(base.layers[0]) },
    { shapeInterval: 0 },
    { pulseDuration: Infinity },
    { layerDelay: -1 },
    { returnDuration: 0 },
    { stopHold: 0 },
    { material: "unknown" },
    { materialIntensity: 0 },
    { glass: "true" },
    { glassRefraction: -1 },
    { glassDispersion: 101 },
    { glassShine: NaN },
    { glassBezel: 0 },
    { blend: "unknown" },
    { scale: 10000 },
    { background: "url(x)" },
    { clip: false },
  ]) {
    assert.equal(
      Boolean(validateRecipe({ ...base, ...patch })),
      false,
      JSON.stringify(patch),
    );
  }
  for (const patch of [
    { shape: "unknown" },
    { color: "red" },
    { opacity: -1 },
    { rotation: Infinity },
    { scale: 0 },
    { visible: "true" },
    { x: 10000 },
    { blend: "unsupported" },
    { material: "unknown" },
  ]) {
    assert.equal(
      Boolean(
        validateRecipe({ ...base, layers: [{ ...base.layers[0], ...patch }] }),
      ),
      false,
      JSON.stringify(patch),
    );
  }
  assert.equal(Boolean(validateRecipe(null)), false);
});

test("the three vivid palettes are preserved alongside four new neon color stories", () => {
  assert.deepEqual(
    PALETTES.slice(0, 3).map((p) => p.name),
    ["The original", "Sage & vermilion", "Cobalt & citron"],
  );
  for (const study of STUDIES)
    assert.ok(study.palette >= 0 && study.palette < PALETTES.length);
  assert.deepEqual(
    PALETTES.slice(3).map((p) => p.name),
    ["Electric ink", "Acid bloom", "Laser violet", "Hot signal"],
  );
});
test("old saved recipes migrate to vivid palettes and new thinking timings without losing layer edits", () => {
  for (let palette = 0; palette < 9; palette++) {
    const old = {
      ...recipeFor(),
      version: 1,
      palette,
      motion: "Drift",
      speed: 1,
      energy: 45,
      clip: false,
    };
    old.layers[0].rotation = 123;
    old.layers[0].color = "#abcdef";
    const previous = structuredClone(old),
      updated = migrateRecipe(old);
    assert.ok(validateRecipe(updated));
    assert.deepEqual(old, previous, "migration must not mutate saved input");
    assert.equal(updated.layers[0].rotation, 123);
    assert.equal(updated.clip, true);
    assert.equal("motion" in updated, false);
    assert.equal("speed" in updated, false);
    if ([0, 4, 5].includes(palette))
      assert.equal(updated.layers[0].color, "#abcdef");
    else
      assert.equal(
        updated.layers[0].color,
        PALETTES[updated.palette].colors[0],
      );
  }
  assert.equal(migrateRecipe({ version: 1, palette: 99, layers: [] }), null);
});

test("saved opacity-flicker recipes upgrade to fast shape-changing thinking without losing artwork", () => {
  const old = {
    ...recipeFor(),
    version: 2,
    pulseDuration: 600,
    layerDelay: 70,
    returnDuration: 520,
    flickerInterval: 120,
  };
  delete old.shapeInterval;
  const migrated = migrateRecipe(old);
  assert.ok(validateRecipe(migrated));
  assert.equal(migrated.version, 6);
  assert.equal(migrated.pulseDuration, 220);
  assert.equal(migrated.layerDelay, 12);
  assert.equal(migrated.returnDuration, 180);
  assert.equal(migrated.shapeInterval, 40);
  assert.equal("flickerInterval" in migrated, false);
  assert.deepEqual(migrated.layers, old.layers);
});

test("the primitive moon, plus, and staircase migrate to fractured abstract forms with individual materials", () => {
  assert.ok(
    !SHAPES.includes("Crescent") &&
      !SHAPES.includes("Cross") &&
      !SHAPES.includes("Stair"),
  );
  const old = {
    ...recipeFor(),
    version: 3,
    layers: recipeFor()
      .layers.slice(0, 3)
      .map((l, i) => ({ ...l, shape: ["Crescent", "Cross", "Stair"][i] })),
  };
  delete old.material;
  delete old.materialIntensity;
  delete old.stopHold;
  const migrated = migrateRecipe(old);
  assert.deepEqual(
    migrated.layers.map((l) => l.shape),
    ["Rift", "Splice", "Fault"],
  );
  assert.equal(migrated.material, "Mixed");
  assert.equal(migrated.materialIntensity, 70);
  assert.equal(migrated.stopHold, 60);
  assert.ok(validateRecipe(migrated));
  assert.equal(MATERIALS.length, 7);
});

test("glass is opt-in and previous recipes keep their composition when the checkbox is introduced", () => {
  const original = recipeFor();
  assert.equal(original.glass, false);
  const old = { ...original, version: 4 };
  delete old.glass;
  delete old.glassRefraction;
  delete old.glassDispersion;
  delete old.glassShine;
  const upgraded = migrateRecipe(old);
  assert.ok(validateRecipe(upgraded));
  assert.equal(upgraded.glass, false);
  assert.deepEqual(upgraded.layers, old.layers);
  const glass = {
    ...upgraded,
    glass: true,
    glassRefraction: 80,
    glassDispersion: 90,
    glassShine: 40,
  };
  assert.deepEqual(migrateRecipe(JSON.parse(JSON.stringify(glass))), glass);
});

test("the earlier shaded sphere upgrades to clear liquid glass with intense dispersion", () => {
  const old = {
    ...recipeFor(),
    version: 5,
    glass: true,
    glassRefraction: 65,
    glassDispersion: 55,
    glassShine: 65,
  };
  delete old.glassBezel;
  const upgraded = migrateRecipe(old);
  assert.equal(upgraded.glass, true);
  assert.equal(upgraded.glassDispersion, 90);
  assert.equal(upgraded.glassShine, 20);
  assert.equal(upgraded.glassBezel, 32);
  assert.deepEqual(upgraded.layers, old.layers);
  assert.ok(validateRecipe(upgraded));
});
