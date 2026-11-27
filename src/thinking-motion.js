import { THINKING_DEFAULTS, SHAPES } from "./mascot.js";

export function nextThinkingShape(current, index) {
  return SHAPES[
    (SHAPES.indexOf(current) + 5 + (index % 3) * 2) % SHAPES.length
  ];
}
export function thinkingShapes(original, index) {
  let current = original;
  return SHAPES.map(() => {
    current = nextThinkingShape(current, index);
    return current;
  });
}
export function pulseFrames(from = "scale(1)") {
  return [
    { transform: from, offset: 0, easing: "cubic-bezier(.45,0,.6,1)" },
    { transform: "scale(.85)", offset: 0.4, easing: "linear" },
    {
      transform: "scale(.85)",
      offset: 0.56,
      easing: "cubic-bezier(.18,.7,.3,1)",
    },
    { transform: "scale(1.1)", offset: 1 },
  ];
}
export function thinkingTiming(recipe, index) {
  return {
    delay: index * (recipe.layerDelay ?? THINKING_DEFAULTS.layerDelay),
    pulseDuration: recipe.pulseDuration ?? THINKING_DEFAULTS.pulseDuration,
    shapeInterval: recipe.shapeInterval ?? THINKING_DEFAULTS.shapeInterval,
    returnDuration: recipe.returnDuration ?? THINKING_DEFAULTS.returnDuration,
    stopHold: recipe.stopHold ?? THINKING_DEFAULTS.stopHold,
  };
}

/** One shared clock changes exactly one layer per tick, only after the entire
 * entry ripple has reached 110%. Scale animations stay interruptible. */
export function createThinkingController(
  layers,
  recipe,
  sampleTransform = (element) => getComputedStyle(element).transform,
  clock = {
    setTimeout: (fn, delay) => setTimeout(fn, delay),
    clearTimeout: (id) => clearTimeout(id),
  },
) {
  let thinking = false,
    reduced = false,
    generation = 0,
    destroyed = false,
    timer = null;
  const tracks = layers.map((layer) => ({
    ...layer,
    scale: null,
    currentShape: layer.shape,
  }));
  function stopClock() {
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
  }
  function cancel(track) {
    track.scale?.cancel();
    track.scale = null;
  }
  function restore(track) {
    track.currentShape = track.shape;
    track.setShape(null);
  }
  function startClock(run) {
    let cursor = 0;
    function tick() {
      if (destroyed || generation !== run || !thinking || reduced) return;
      const index = cursor++ % tracks.length,
        track = tracks[index];
      track.currentShape = nextThinkingShape(track.currentShape, index);
      track.setShape(track.currentShape);
      timer = clock.setTimeout(
        tick,
        recipe.shapeInterval ?? THINKING_DEFAULTS.shapeInterval,
      );
    }
    if (tracks.length) tick();
  }
  function setThinking(next, reduceMotion = false) {
    if (destroyed || (next === thinking && reduceMotion === reduced)) return;
    thinking = next;
    reduced = reduceMotion;
    stopClock();
    const run = ++generation;
    let remaining = tracks.length;
    // Settle the geometry first. No shape is restored during or after resizing.
    if (!thinking || reduced) tracks.forEach(restore);
    tracks.forEach((track, index) => {
      const from = sampleTransform(track.pulse) || "scale(1)",
        timing = thinkingTiming(recipe, index);
      cancel(track);
      if (reduced) return;
      if (thinking) {
        const animation = track.pulse.animate(
          pulseFrames(from === "none" ? "scale(1)" : from),
          { duration: timing.pulseDuration, delay: timing.delay, fill: "both" },
        );
        track.scale = animation;
        animation.finished
          .then(() => {
            if (destroyed || generation !== run || !thinking) return;
            if (--remaining === 0) startClock(run);
          })
          .catch(() => {});
      } else {
        const animation = track.pulse.animate(
          [
            { transform: from === "none" ? "scale(1)" : from },
            { transform: "scale(1)" },
          ],
          {
            duration: timing.returnDuration,
            delay: timing.stopHold + timing.delay,
            easing: "cubic-bezier(.2,1.35,.35,1)",
            fill: "both",
          },
        );
        track.scale = animation;
        animation.finished
          .then(() => {
            if (generation === run && !thinking) {
              animation.cancel();
              track.scale = null;
            }
          })
          .catch(() => {});
      }
    });
  }
  return {
    setThinking,
    destroy() {
      destroyed = true;
      ++generation;
      stopClock();
      tracks.forEach((track) => {
        cancel(track);
        restore(track);
      });
    },
  };
}
