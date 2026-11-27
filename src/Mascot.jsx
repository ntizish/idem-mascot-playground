import React, {
  useId,
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  forwardRef,
  memo,
} from "react";
import {
  createThinkingController,
  thinkingTiming,
  thinkingShapes,
} from "./thinking-motion.js";
import { random, SHAPES } from "./mascot";
import { MaterialDefs, MaterialInk, layerMaterial } from "./materials.jsx";
import { GlassDefs, GlassSurface } from "./glass.jsx";

export function Shape({ type, seed }) {
  const r = random(seed),
    lines = [];
  switch (type) {
    case "Field":
      return (
        <path d="M-143-48C-134-118-45-149 35-126S160-64 146 20 66 143-17 137-163 53-143-48Z" />
      );
    case "Petal":
      return (
        <path d="M-126 72C-155-24-35-148 84-115 166-92 112-21 58 39S-97 172-126 72Z" />
      );
    case "Prism":
      return (
        <path d="M-145 88-34-123 15-75 110-140 79 17 144 82 21 56-58 127-78 29Z" />
      );
    case "Ribbon":
      return <path d="M-139-93-99-119 95 68 137 29 159 68 95 132Z" />;
    case "Orbit":
      return (
        <g fill="none" stroke="currentColor">
          {[0, 1, 2, 3, 4].map((i) => (
            <ellipse
              key={i}
              rx={114 + i * 5}
              ry={102 + i * 6}
              strokeWidth={i === 2 ? 3 : 1.3}
              transform={`rotate(${i * 9})`}
            />
          ))}
        </g>
      );
    case "Hatch":
      return (
        <g stroke="currentColor" strokeWidth="2.4">
          {Array.from({ length: 33 }, (_, i) => (
            <path
              key={i}
              d={`M${-125 + i * 7.5} ${-100 + r() * 40}v${160 + r() * 55}`}
            />
          ))}
        </g>
      );
    case "Comb":
      return (
        <g>
          {Array.from({ length: 15 }, (_, i) => (
            <rect
              key={i}
              x={-115 + i * 15}
              y={-104 + r() * 28}
              width={4 + r() * 6}
              height={160 + r() * 65}
            />
          ))}
        </g>
      );
    case "Lattice":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.4">
          {Array.from({ length: 16 }, (_, i) => (
            <React.Fragment key={i}>
              <path d={`M-125 ${-115 + i * 15}H120`} />
              <path d={`M${-115 + i * 15}-125V120`} />
            </React.Fragment>
          ))}
        </g>
      );
    case "Rift":
      return (
        <path d="M-145-84-76-111-52-61 11-132 118-93 83-21 144 46 59 58 85 126-27 100-61 34-123 73-97-3Z" />
      );
    case "Scribble":
      for (let i = 0; i < 19; i++)
        lines.push(
          <path
            key={i}
            d={`M${-125 + r() * 60} ${-110 + r() * 200}C${-100 + r() * 200} ${-180 + r() * 50} ${90 + r() * 60} ${-70 + r() * 160} ${-80 + r() * 170} ${85 + r() * 45}S${-180 + r() * 50} ${-40 + r() * 100} ${80 + r() * 50} ${-100 + r() * 200}`}
          />,
        );
      return (
        <g fill="none" stroke="currentColor" strokeWidth="1.3">
          {lines}
        </g>
      );
    case "Constellation":
      return (
        <g>
          {Array.from({ length: 150 }, (_, i) => {
            const a = r() * Math.PI * 2,
              d = Math.sqrt(r()) * 134;
            return (
              <circle
                key={i}
                cx={Math.cos(a) * d}
                cy={Math.sin(a) * d}
                r={0.8 + r() * 2.8}
              />
            );
          })}
        </g>
      );
    case "Fault":
      return (
        <path d="M-135 105-116 34-70 45-52-26-3-13 29-123 86-100 69-34 133-8 101 48 57 40 26 112-22 91-51 134Z" />
      );
    case "Splice":
      return (
        <path d="M-143 44-27-95 19-76-67 69Z M-46 117 67-128 102-108 8 130Z M23 63 122-30 145 8 74 103Z" />
      );
    case "Wave":
      return (
        <g fill="none" stroke="currentColor" strokeWidth="5">
          {Array.from({ length: 11 }, (_, i) => (
            <path key={i} d={`M-135 ${-100 + i * 20}q45-60 90 0t90 0t90 0`} />
          ))}
        </g>
      );
    case "Fan":
      return (
        <g>
          {Array.from({ length: 13 }, (_, i) => (
            <path
              key={i}
              d="M0 20-10-143H4Z"
              transform={`rotate(${i * 14 - 84})`}
            />
          ))}
        </g>
      );
    case "Loop":
      return (
        <path
          d="M-120-74C-25-152 130-96 116 3S-74 151-112 58 40-82 89 12 5 137-63 100"
          fill="none"
          stroke="currentColor"
          strokeWidth="24"
        />
      );
    default:
      return null;
  }
}
export const motionCSS = `
.mascot-svg{overflow:hidden;border-radius:50%}
.mascot-svg .layer-pulse{transform-box:fill-box;transform-origin:center;transform:scale(1)}
.mascot-svg[data-live-motion="false"][data-state="thinking"] .layer-pulse{animation:thinking-enter var(--pulse-duration) var(--layer-delay) both}
.mascot-svg .shape-step{visibility:hidden}
.mascot-svg[data-live-motion="false"][data-state="thinking"] .shape-original{animation:thinking-original 1ms linear var(--first-shape-delay) forwards}
.mascot-svg[data-live-motion="false"][data-state="thinking"] .shape-step{animation:thinking-shape var(--shape-cycle) steps(1,end) var(--shape-delay) infinite}
@keyframes thinking-enter{
  0%{transform:scale(1);animation-timing-function:cubic-bezier(.45,0,.6,1)}
  40%{transform:scale(.85);animation-timing-function:linear}
  56%{transform:scale(.85);animation-timing-function:cubic-bezier(.18,.7,.3,1)}
  100%{transform:scale(1.1)}
}
@keyframes thinking-original{0%,100%{visibility:hidden}}
@keyframes thinking-shape{0%{visibility:visible}${100 / SHAPES.length}%,100%{visibility:hidden}}
@media(prefers-reduced-motion:reduce){.mascot-svg .layer-pulse,.mascot-svg .shape-original,.mascot-svg .shape-step{animation:none!important}}
`;
const LiveShape = memo(
  forwardRef(function LiveShape({ type, seed }, ref) {
    const [swapped, setSwapped] = useState(null);
    useImperativeHandle(ref, () => ({ setShape: setSwapped }), []);
    useEffect(() => setSwapped(null), [type, seed]);
    return <Shape type={swapped || type} seed={seed} />;
  }),
);
function ExportThinkingShapes({ type, index, seed, uid, recipe, count }) {
  const turn = count * recipe.shapeInterval,
    cycle = SHAPES.length * turn;
  const settled =
    recipe.pulseDuration + Math.max(0, count - 1) * recipe.layerDelay;
  return (
    <>
      <g className="shape-original">
        <Shape type={type} seed={seed} />
      </g>
      {thinkingShapes(type, index).map((shape, step) => (
        <g
          key={shape}
          className="shape-step"
          style={{
            "--shape-delay": `${settled + index * recipe.shapeInterval + step * turn}ms`,
            "--shape-cycle": `${cycle}ms`,
          }}
        >
          <use href={`#${uid}-shape-${shape}-${index}`} />
        </g>
      ))}
    </>
  );
}
function useThinkingMotion(svgRef, glyphs, recipe, state, live) {
  const controller = useRef(null),
    thinking = useRef(state === "thinking");
  thinking.current = state === "thinking";
  const signature = recipe.layers
    .filter((layer) => layer.visible)
    .map((layer) => `${layer.id}:${layer.shape}`)
    .join("|");
  useEffect(() => {
    if (!live || !svgRef.current) return;
    const nodes = [...svgRef.current.querySelectorAll(".layer-pulse")].map(
      (pulse) => {
        const id = pulse.dataset.layerId;
        return {
          pulse,
          shape: recipe.layers.find((layer) => layer.id === id).shape,
          setShape: (shape) => glyphs.current.get(id)?.setShape(shape),
        };
      },
    );
    if (!nodes[0]?.pulse.animate) {
      svgRef.current.dataset.liveMotion = "false";
      return;
    }
    const motion = createThinkingController(nodes, recipe),
      media = matchMedia("(prefers-reduced-motion: reduce)");
    controller.current = { motion, media };
    const sync = () => motion.setThinking(thinking.current, media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => {
      media.removeEventListener("change", sync);
      motion.destroy();
      controller.current = null;
    };
  }, [
    live,
    signature,
    recipe.seed,
    recipe.pulseDuration,
    recipe.layerDelay,
    recipe.shapeInterval,
    recipe.returnDuration,
    recipe.stopHold,
  ]);
  useEffect(() => {
    const c = controller.current;
    c?.motion.setThinking(state === "thinking", c.media.matches);
  }, [state]);
}
export default function Mascot({
  recipe,
  state = "idle",
  live = true,
  className = "",
  id,
  small = false,
  selected = null,
  onSelect,
}) {
  const svgRef = useRef(null),
    glyphs = useRef(new Map());
  useThinkingMotion(svgRef, glyphs, recipe, state, live);
  const visibleCount = recipe.layers.filter((layer) => layer.visible).length;
  const generated = useId().replaceAll(":", ""),
    uid = id || generated,
    r = random(recipe.seed + 999);
  const dots = Array.from(
    { length: small ? 0 : Math.round(recipe.grain * 8) },
    (_, i) => {
      const a = r() * Math.PI * 2,
        d = Math.sqrt(r()) * 174;
      return (
        <circle
          key={i}
          cx={200 + Math.cos(a) * d}
          cy={200 + Math.sin(a) * d}
          r={0.25 + r() * 0.9}
          opacity={0.15 + r() * 0.4}
        />
      );
    },
  );
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      ref={svgRef}
      viewBox="24 24 352 352"
      className={`mascot-svg ${className}`}
      role="img"
      aria-label={`${recipe.name}, ${state} abstract agent mascot`}
      data-state={state}
      data-live-motion={live}
      data-glass={recipe.glass}
    >
      <style>{motionCSS}</style>
      <defs>
        {recipe.glass && <GlassDefs uid={uid} recipe={recipe} small={small} />}
        {recipe.layers
          .filter((l) => l.visible)
          .map((l, i) => (
            <MaterialDefs
              key={l.id}
              id={`${uid}-material-${i}`}
              material={layerMaterial(recipe, l, i)}
              intensity={recipe.materialIntensity}
              seed={recipe.seed + recipe.layers.indexOf(l) * 197}
              color={l.color}
              small={small}
            />
          ))}
        {!live &&
          state === "thinking" &&
          recipe.layers
            .filter((layer) => layer.visible)
            .flatMap((layer, index) =>
              SHAPES.map((type) => (
                <g
                  key={`${layer.id}-${type}`}
                  id={`${uid}-shape-${type}-${index}`}
                >
                  <Shape
                    type={type}
                    seed={recipe.seed + recipe.layers.indexOf(layer) * 113}
                  />
                </g>
              )),
            )}
        <clipPath id={`${uid}-clip`}>
          <circle cx="200" cy="200" r="176" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${uid}-clip)`} style={{ isolation: "isolate" }}>
        <g
          data-glass={recipe.glass ? "refracted-art" : undefined}
          filter={recipe.glass ? `url(#${uid}-glass-lens)` : undefined}
        >
          <g>
            <g transform={`translate(200 200) scale(${recipe.scale / 100})`}>
              {recipe.layers
                .filter((l) => l.visible)
                .map((l, i) => (
                  <g
                    key={l.id}
                    transform={`translate(${(l.x * recipe.spread) / 65} ${(l.y * recipe.spread) / 65}) rotate(${l.rotation}) scale(${l.scale})`}
                    style={{
                      mixBlendMode:
                        l.blend && l.blend !== "inherit"
                          ? l.blend
                          : recipe.blend,
                    }}
                    opacity={l.opacity}
                  >
                    <g
                      className="layer-pulse"
                      data-layer-id={l.id}
                      style={{
                        "--layer-delay": `${thinkingTiming(recipe, i).delay}ms`,
                        "--pulse-duration": `${thinkingTiming(recipe, i).pulseDuration}ms`,
                        "--first-shape-delay": `${recipe.pulseDuration + Math.max(0, visibleCount - 1) * recipe.layerDelay + i * recipe.shapeInterval}ms`,
                      }}
                    >
                      <MaterialInk
                        id={`${uid}-material-${i}`}
                        material={layerMaterial(recipe, l, i)}
                        intensity={recipe.materialIntensity}
                        recipe={recipe}
                        index={i}
                        color={l.color}
                        onClick={
                          onSelect
                            ? (e) => {
                                e.stopPropagation();
                                onSelect(l.id);
                              }
                            : undefined
                        }
                      >
                        {live ? (
                          <LiveShape
                            ref={(node) => {
                              if (node) glyphs.current.set(l.id, node);
                              else glyphs.current.delete(l.id);
                            }}
                            type={l.shape}
                            seed={recipe.seed + recipe.layers.indexOf(l) * 113}
                          />
                        ) : state === "thinking" ? (
                          <ExportThinkingShapes
                            type={l.shape}
                            index={i}
                            seed={recipe.seed + recipe.layers.indexOf(l) * 113}
                            uid={uid}
                            recipe={recipe}
                            count={visibleCount}
                          />
                        ) : (
                          <Shape
                            type={l.shape}
                            seed={recipe.seed + recipe.layers.indexOf(l) * 113}
                          />
                        )}
                      </MaterialInk>
                      {selected === l.id && (
                        <rect
                          x="-147"
                          y="-147"
                          width="294"
                          height="294"
                          fill="none"
                          stroke="#5D78A1"
                          strokeDasharray="4 6"
                          strokeWidth="1.2"
                          pointerEvents="none"
                        />
                      )}
                    </g>
                  </g>
                ))}
            </g>
            <g
              fill={recipe.background === "dark" ? "#fff" : "#172c28"}
              pointerEvents="none"
            >
              {dots}
            </g>
          </g>
        </g>
        {recipe.glass && <GlassSurface uid={uid} recipe={recipe} />}
      </g>
    </svg>
  );
}
