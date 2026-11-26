import test from "node:test";
import assert from "node:assert/strict";
import { recipeFor, SHAPES } from "./mascot.js";
import { createThinkingController, thinkingShapes } from "./thinking-motion.js";

function element() {
  return {
    transform: "none",
    calls: [],
    animate(frames, options) {
      let resolve, reject;
      const animation = {
        frames,
        options,
        cancelled: false,
        finished: new Promise((yes, no) => {
          resolve = yes;
          reject = no;
        }),
        finish() {
          resolve();
        },
        cancel() {
          this.cancelled = true;
          reject(new Error("cancelled"));
        },
      };
      this.calls.push(animation);
      return animation;
    },
  };
}
function fixture() {
  const jobs = new Map();
  let id = 0;
  const clock = {
    setTimeout(fn, delay) {
      jobs.set(++id, { fn, delay });
      return id;
    },
    clearTimeout(id) {
      jobs.delete(id);
    },
    runNext() {
      const next = jobs.entries().next().value;
      if (!next) return false;
      jobs.delete(next[0]);
      next[1].fn();
      return true;
    },
    get jobs() {
      return [...jobs.values()];
    },
  };
  const changes = [];
  const layers = ["Field", "Hatch", "Orbit"].map((shape, index) => ({
    pulse: element(),
    shape,
    setShape(next) {
      changes.push({ index, shape: next });
    },
  }));
  const recipe = recipeFor(),
    controller = createThinkingController(
      layers,
      recipe,
      (node) => node.transform,
      clock,
    );
  return { layers, recipe, controller, clock, changes };
}
async function finishEntry(layers) {
  layers.forEach((layer) => layer.pulse.calls[0].finish());
  await Promise.resolve();
}

test("the faster entry preserves 100% → 85% → 110% and waits for every layer before changing shapes", async () => {
  const { layers, recipe, controller, clock, changes } = fixture();
  assert.ok(
    recipe.pulseDuration + 10 * recipe.layerDelay < 400,
    "the default eleven-layer entry should finish in under 400 ms",
  );
  controller.setThinking(true);
  layers.forEach((layer, index) => {
    const pulse = layer.pulse.calls[0];
    assert.equal(pulse.options.delay, index * recipe.layerDelay);
    assert.deepEqual(
      pulse.frames.map((f) => f.transform),
      ["scale(1)", "scale(.85)", "scale(.85)", "scale(1.1)"],
    );
    assert.ok(pulse.frames[2].offset > pulse.frames[1].offset);
    assert.equal(
      pulse.options.iterations,
      undefined,
      "the scale pulse must not repeat",
    );
  });
  layers[0].pulse.calls[0].finish();
  layers[1].pulse.calls[0].finish();
  await Promise.resolve();
  assert.equal(
    changes.length,
    0,
    "shape changes must wait for the complete entry ripple",
  );
  assert.equal(clock.jobs.length, 0);
  layers[2].pulse.calls[0].finish();
  await Promise.resolve();
  assert.equal(changes.length, 1);
  assert.equal(changes[0].index, 0);
  assert.notEqual(changes[0].shape, layers[0].shape);
  assert.equal(clock.jobs.length, 1);
  assert.equal(clock.jobs[0].delay, 40);
  controller.setThinking(true);
  assert.equal(
    layers[0].pulse.calls.length,
    1,
    "re-renders must not replay the pulse",
  );
  controller.destroy();
});

test("one shared clock swaps exactly one layer per moment, in order, while the scale stays at 110%", async () => {
  const { layers, controller, clock, changes } = fixture();
  controller.setThinking(true);
  await finishEntry(layers);
  for (let tick = 0; tick < 10; tick++) {
    const before = changes.length;
    clock.runNext();
    assert.equal(
      changes.length,
      before + 1,
      "one tick must change exactly one vector",
    );
    assert.equal(
      clock.jobs.length,
      1,
      "there must be a single shared swap timer",
    );
  }
  assert.deepEqual(
    changes.map((c) => c.index),
    [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1],
  );
  assert.ok(
    layers.every(
      (l) =>
        l.pulse.calls.length === 1 &&
        l.pulse.calls[0].frames.at(-1).transform === "scale(1.1)",
    ),
  );
  controller.destroy();
});

test("stopping settles all vectors first, then holds before the staggered size return", async () => {
  const { layers, recipe, controller, clock, changes } = fixture();
  controller.setThinking(true);
  await finishEntry(layers);
  clock.runNext();
  layers.forEach((l) => {
    l.pulse.transform = "matrix(1.1, 0, 0, 1.1, 0, 0)";
  });
  controller.setThinking(false);
  const stoppedCount = changes.length;
  assert.deepEqual(
    changes.slice(-3),
    [
      { index: 0, shape: null },
      { index: 1, shape: null },
      { index: 2, shape: null },
    ],
    "all original vectors must settle before the size changes",
  );
  assert.ok(
    layers.every(
      (layer) => layer.pulse.calls[1].options.delay >= recipe.stopHold,
    ),
  );
  assert.equal(clock.jobs.length, 0);
  assert.equal(clock.runNext(), false);
  assert.equal(changes.length, stoppedCount);
  layers.forEach((layer, index) => {
    const release = layer.pulse.calls[1];
    assert.equal(release.frames[0].transform, layer.pulse.transform);
    assert.equal(release.frames.at(-1).transform, "scale(1)");
    assert.equal(
      release.options.delay,
      recipe.stopHold + index * recipe.layerDelay,
    );
    assert.equal(release.options.duration, recipe.returnDuration);
  });
  layers[0].pulse.calls[1].finish();
  await Promise.resolve();
  assert.equal(
    changes.length,
    stoppedCount,
    "finishing a size return must never change a shape",
  );
  controller.destroy();
});

test("quick reversals continue from the current size and cannot start a stale shape-change clock", async () => {
  const { layers, controller, clock, changes } = fixture();
  controller.setThinking(true);
  layers[0].pulse.transform = "matrix(.93, 0, 0, .93, 0, 0)";
  controller.setThinking(false);
  assert.equal(
    layers[0].pulse.calls[1].frames[0].transform,
    layers[0].pulse.transform,
  );
  await finishEntry(layers);
  assert.equal(clock.jobs.length, 0);
  assert.ok(changes.every((change) => change.shape === null));
  layers[0].pulse.transform = "matrix(.98, 0, 0, .98, 0, 0)";
  controller.setThinking(true);
  assert.equal(
    layers[0].pulse.calls[2].frames[0].transform,
    layers[0].pulse.transform,
  );
  controller.destroy();
  const count = changes.length;
  layers.forEach((l) => l.pulse.calls.at(-1).finish());
  await Promise.resolve();
  assert.equal(changes.length, count);
  assert.equal(clock.jobs.length, 0);
});

test("reduced motion and cleanup cancel the shared clock and restore the original vectors", async () => {
  const { layers, controller, clock, changes } = fixture();
  controller.setThinking(true, true);
  assert.ok(layers.every((l) => l.pulse.calls.length === 0));
  assert.ok(changes.every((c) => c.shape === null));
  controller.setThinking(true, false);
  await finishEntry(layers);
  assert.equal(clock.jobs.length, 1);
  controller.setThinking(true, true);
  assert.equal(clock.jobs.length, 0);
  assert.ok(changes.slice(-3).every((c) => c.shape === null));
  controller.destroy();
});

test("each layer cycles through the shape library without consecutive duplicates", () => {
  for (const original of SHAPES)
    for (let layer = 0; layer < 24; layer++) {
      const sequence = thinkingShapes(original, layer);
      assert.equal(new Set(sequence).size, SHAPES.length);
      assert.notEqual(sequence[0], original);
      assert.equal(sequence.at(-1), original);
      sequence
        .slice(1)
        .forEach((shape, i) => assert.notEqual(shape, sequence[i]));
    }
});
