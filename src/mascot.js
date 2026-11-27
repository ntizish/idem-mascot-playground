export const PALETTES = [
  {
    name: "The original",
    colors: ["#183b46", "#e65237", "#e6bd45", "#578576", "#313f93", "#a9b9a0"],
  },
  {
    name: "Sage & vermilion",
    colors: ["#263e36", "#92ab8b", "#d84229", "#dc9468", "#d6d39e", "#292c28"],
  },
  {
    name: "Cobalt & citron",
    colors: ["#223aa3", "#657cc4", "#e2d449", "#a4b6a0", "#17254b", "#e87654"],
  },
  {
    name: "Electric ink",
    colors: ["#3900FF", "#FF1FA8", "#D6FF00", "#00F5BC", "#FF632F", "#14103E"],
  },
  {
    name: "Acid bloom",
    colors: ["#B6FF00", "#FF3D8D", "#7628FF", "#00EFDA", "#FF8B00", "#1C1138"],
  },
  {
    name: "Laser violet",
    colors: ["#7200FF", "#F500ED", "#19FFD0", "#FF4B32", "#EAFF36", "#12103B"],
  },
  {
    name: "Hot signal",
    colors: ["#FF2B4E", "#FF6A00", "#FBFF00", "#2345FF", "#00F5A3", "#161638"],
  },
];
export const MATERIALS = [
  "Punctured",
  "Bitmap",
  "Dry ink",
  "Halftone",
  "Overprint",
  "Etched",
  "Neon edge",
];
function upgradeLayers(layers) {
  return Array.isArray(layers)
    ? layers.map(
        (l) =>
          l && {
            ...l,
            shape:
              { Crescent: "Rift", Cross: "Splice", Stair: "Fault" }[l.shape] ||
              l.shape,
          },
      )
    : [];
}
export const GLASS_DEFAULTS = {
  glass: false,
  glassRefraction: 70,
  glassDispersion: 90,
  glassShine: 20,
  glassBezel: 32,
};
export const THINKING_DEFAULTS = {
  pulseDuration: 220,
  layerDelay: 12,
  shapeInterval: 40,
  returnDuration: 180,
  stopHold: 60,
};
export const SHAPES = [
  "Field",
  "Petal",
  "Prism",
  "Ribbon",
  "Orbit",
  "Hatch",
  "Comb",
  "Lattice",
  "Rift",
  "Scribble",
  "Constellation",
  "Fault",
  "Splice",
  "Wave",
  "Fan",
  "Loop",
];
export const STUDIES = [
  {
    name: "Assemblage",
    note: "A little of everything.",
    seed: 8217,
    palette: 0,
    count: 11,
  },
  {
    name: "Quiet orbit",
    note: "Room to think.",
    seed: 7913,
    palette: 2,
    count: 6,
  },
  {
    name: "Counterpoint",
    note: "Different parts. One mind.",
    seed: 2186,
    palette: 1,
    count: 9,
  },
  {
    name: "Blue note",
    note: "An unexpected rhythm.",
    seed: 3162,
    palette: 4,
    count: 10,
  },
  {
    name: "Soft signal",
    note: "Something taking shape.",
    seed: 5294,
    palette: 0,
    count: 7,
  },
  {
    name: "Palimpsest",
    note: "One thought over another.",
    seed: 8421,
    palette: 0,
    count: 15,
  },
  {
    name: "Wildflower",
    note: "A small, growing idea.",
    seed: 1095,
    palette: 1,
    count: 8,
  },
  {
    name: "Afterimage",
    note: "A thought that stays.",
    seed: 6690,
    palette: 5,
    count: 12,
  },
  {
    name: "Common ground",
    note: "Many ways of seeing.",
    seed: 4071,
    palette: 1,
    count: 9,
  },
  {
    name: "Paper machine",
    note: "Beautifully unfinished.",
    seed: 9132,
    palette: 0,
    count: 13,
  },
  {
    name: "Sunroom",
    note: "A warmer kind of focus.",
    seed: 2284,
    palette: 6,
    count: 7,
  },
  {
    name: "Offbeat",
    note: "Following another thread.",
    seed: 5721,
    palette: 3,
    count: 14,
  },
];
export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export function makeLayers(seed, count = 11, palette = 0) {
  const r = random(seed),
    colors = PALETTES[palette].colors;
  const base = [
    "Field",
    "Petal",
    "Prism",
    "Hatch",
    "Orbit",
    "Ribbon",
    "Comb",
    "Scribble",
    "Lattice",
    "Constellation",
    "Rift",
  ];
  return Array.from({ length: count }, (_, i) => ({
    id: `${seed}-${i}`,
    shape:
      i < base.length
        ? base[(i + (seed % 3)) % base.length]
        : SHAPES[Math.floor(r() * SHAPES.length)],
    color: colors[i % colors.length],
    x: (r() - 0.5) * 110,
    y: (r() - 0.5) * 110,
    scale: i === 0 ? 1.15 : 0.55 + r() * 0.6,
    rotation: Math.round(r() * 360),
    opacity: i === 0 ? 0.55 : 0.65 + r() * 0.3,
    visible: true,
  }));
}
const ARRANGEMENTS = {
  "Quiet orbit": ["Field", "Orbit", "Rift", "Loop", "Constellation", "Prism"],
  Counterpoint: [
    "Petal",
    "Prism",
    "Field",
    "Ribbon",
    "Splice",
    "Lattice",
    "Orbit",
    "Fan",
    "Constellation",
  ],
  "Blue note": [
    "Field",
    "Field",
    "Petal",
    "Comb",
    "Ribbon",
    "Wave",
    "Orbit",
    "Prism",
    "Constellation",
    "Hatch",
  ],
  "Soft signal": [
    "Petal",
    "Field",
    "Rift",
    "Loop",
    "Orbit",
    "Ribbon",
    "Constellation",
  ],
  Palimpsest: [
    "Field",
    "Petal",
    "Prism",
    "Lattice",
    "Scribble",
    "Orbit",
    "Ribbon",
    "Hatch",
    "Fault",
    "Constellation",
    "Rift",
    "Wave",
    "Fan",
    "Orbit",
    "Lattice",
  ],
  Wildflower: [
    "Petal",
    "Petal",
    "Field",
    "Fan",
    "Loop",
    "Rift",
    "Orbit",
    "Constellation",
  ],
  Afterimage: [
    "Field",
    "Petal",
    "Field",
    "Loop",
    "Orbit",
    "Rift",
    "Ribbon",
    "Wave",
    "Prism",
    "Constellation",
    "Hatch",
    "Splice",
  ],
  "Common ground": [
    "Field",
    "Prism",
    "Fault",
    "Field",
    "Ribbon",
    "Fan",
    "Lattice",
    "Orbit",
    "Constellation",
  ],
  "Paper machine": [
    "Field",
    "Fault",
    "Splice",
    "Ribbon",
    "Comb",
    "Prism",
    "Hatch",
    "Loop",
    "Wave",
    "Lattice",
    "Orbit",
    "Constellation",
    "Fan",
  ],
  Sunroom: [
    "Field",
    "Petal",
    "Fan",
    "Rift",
    "Orbit",
    "Ribbon",
    "Constellation",
  ],
  Offbeat: [
    "Field",
    "Petal",
    "Prism",
    "Splice",
    "Ribbon",
    "Fan",
    "Scribble",
    "Fault",
    "Orbit",
    "Wave",
    "Comb",
    "Rift",
    "Constellation",
    "Lattice",
  ],
};
export function recipeFor(study = STUDIES[0]) {
  const layers = makeLayers(study.seed, study.count, study.palette),
    arrangement = ARRANGEMENTS[study.name];
  if (arrangement)
    layers.forEach((l, i) => {
      l.shape = arrangement[i];
      if (["Hatch", "Comb", "Scribble", "Lattice", "Wave"].includes(l.shape))
        l.opacity = 0.45;
      if (["Splice", "Fault", "Ribbon", "Prism"].includes(l.shape) && i > 2)
        l.scale *= 0.72;
      if (["Quiet orbit", "Soft signal", "Sunroom"].includes(study.name)) {
        l.opacity *= 0.8;
        if (i > 2) {
          l.scale *= 0.7;
          l.x *= 1.5;
          l.y *= 1.5;
        }
      }
      if (study.name === "Wildflower" && l.shape === "Petal") {
        l.rotation = i * 105;
        l.x = i ? 35 : -35;
        l.y = 0;
        l.opacity = 0.72;
      }
    });
  return {
    version: 6,
    name: study.name,
    seed: study.seed,
    palette: study.palette,
    layers,
    blend: "multiply",
    spread: 65,
    grain: 32,
    material: "Mixed",
    materialIntensity: 70,
    ...GLASS_DEFAULTS,
    scale: 100,
    ...THINKING_DEFAULTS,
    background: "paper",
    clip: true,
  };
}
export function validateRecipe(v) {
  const finite = (x, a, b) =>
    typeof x === "number" && Number.isFinite(x) && x >= a && x <= b;
  return (
    v?.version === 6 &&
    typeof v.name === "string" &&
    v.name.length <= 80 &&
    finite(v.seed, 0, 4294967295) &&
    Number.isInteger(v.palette) &&
    PALETTES[v.palette] &&
    Array.isArray(v.layers) &&
    v.layers.length > 0 &&
    v.layers.length <= 24 &&
    new Set(v.layers.map((l) => l?.id)).size === v.layers.length &&
    v.layers.every(
      (l) =>
        l &&
        typeof l.id === "string" &&
        l.id.length <= 128 &&
        SHAPES.includes(l.shape) &&
        /^#[0-9a-f]{6}$/i.test(l.color) &&
        finite(l.x, -200, 200) &&
        finite(l.y, -200, 200) &&
        finite(l.scale, 0.1, 3) &&
        finite(l.rotation, -360, 360) &&
        finite(l.opacity, 0, 1) &&
        (l.blend === undefined ||
          [
            "inherit",
            "normal",
            "multiply",
            "overlay",
            "screen",
            "darken",
            "difference",
          ].includes(l.blend)) &&
        (l.material === undefined ||
          l.material === "inherit" ||
          MATERIALS.includes(l.material)) &&
        typeof l.visible === "boolean",
    ) &&
    [
      "normal",
      "multiply",
      "overlay",
      "screen",
      "darken",
      "difference",
    ].includes(v.blend) &&
    finite(v.spread, 0, 100) &&
    finite(v.grain, 0, 100) &&
    finite(v.scale, 50, 140) &&
    finite(v.pulseDuration, 100, 500) &&
    finite(v.layerDelay, 0, 60) &&
    finite(v.shapeInterval, 20, 160) &&
    finite(v.returnDuration, 100, 500) &&
    finite(v.stopHold, 20, 180) &&
    (v.material === "Mixed" || MATERIALS.includes(v.material)) &&
    finite(v.materialIntensity, 20, 100) &&
    ["paper", "white", "dark", "transparent"].includes(v.background) &&
    v.clip === true &&
    typeof v.glass === "boolean" &&
    finite(v.glassRefraction, 0, 100) &&
    finite(v.glassDispersion, 0, 100) &&
    finite(v.glassShine, 0, 100) &&
    finite(v.glassBezel, 10, 48)
  );
}

/** Keep earlier saved studies editable while retiring the muted palettes and motion modes. */
export function migrateRecipe(value) {
  if (value?.version === 6) return validateRecipe(value) ? value : null;
  if (value?.version === 5) {
    const recipe = {
      ...value,
      version: 6,
      glassRefraction: 70,
      glassDispersion: 90,
      glassShine: 20,
      glassBezel: 32,
    };
    return validateRecipe(recipe) ? recipe : null;
  }
  if (value?.version === 4) {
    const recipe = { ...value, version: 6, ...GLASS_DEFAULTS };
    return validateRecipe(recipe) ? recipe : null;
  }
  if (value?.version === 3) {
    const recipe = {
      ...value,
      version: 6,
      stopHold: 60,
      material: "Mixed",
      materialIntensity: 70,
      ...GLASS_DEFAULTS,
      layers: upgradeLayers(value.layers),
    };
    return validateRecipe(recipe) ? recipe : null;
  }
  if (value?.version === 2) {
    const { flickerInterval, ...rest } = value;
    const faster = (v, ratio, min, max) =>
      Math.min(max, Math.max(min, Math.round(v * ratio)));
    const recipe = {
      ...rest,
      version: 6,
      pulseDuration: faster(value.pulseDuration, 220 / 600, 100, 500),
      layerDelay: faster(value.layerDelay, 12 / 70, 0, 60),
      returnDuration: faster(value.returnDuration, 180 / 520, 100, 500),
      shapeInterval: 40,
      stopHold: 60,
      material: "Mixed",
      materialIntensity: 70,
      ...GLASS_DEFAULTS,
      layers: upgradeLayers(value.layers),
    };
    return validateRecipe(recipe) ? recipe : null;
  }
  if (
    value?.version !== 1 ||
    !Number.isInteger(value.palette) ||
    value.palette < 0 ||
    value.palette > 8 ||
    !Array.isArray(value.layers)
  )
    return null;
  const map = [0, 0, 2, 0, 1, 2, 2, 1, 0],
    palette = map[value.palette];
  const retained = [0, 4, 5].includes(value.palette);
  const { motion, speed, energy, ...rest } = value;
  const recipe = {
    ...rest,
    version: 6,
    palette,
    clip: true,
    ...THINKING_DEFAULTS,
    material: "Mixed",
    materialIntensity: 70,
    ...GLASS_DEFAULTS,
    layers: upgradeLayers(value.layers).map(
      (layer, i) =>
        layer && {
          ...layer,
          ...(!retained && { color: PALETTES[palette].colors[i % 6] }),
        },
    ),
  };
  return validateRecipe(recipe) ? recipe : null;
}
