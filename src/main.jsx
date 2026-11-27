import React, { useState, useEffect, useRef, memo } from "react";
import { createRoot } from "react-dom/client";
import {
  Shuffle,
  Play,
  Square,
  Plus,
  Check,
  ChevronDown,
  Download,
  Bookmark,
  Grid2X2,
  SlidersHorizontal,
  Layers,
  Activity,
  RotateCcw,
  Undo2,
  Redo2,
  X,
  Eye,
  EyeOff,
  Trash2,
  ChevronUp,
  Upload,
  Maximize2,
  Copy,
  Info,
} from "lucide-react";
import Mascot from "./Mascot.jsx";
import { makeSvg } from "./export.jsx";
import {
  PALETTES,
  STUDIES,
  SHAPES,
  MATERIALS,
  makeLayers,
  recipeFor,
  migrateRecipe,
} from "./mascot";
import "./style.css";

const PRESETS = STUDIES.map(recipeFor),
  MemoMascot = memo(Mascot);
const BACKGROUNDS = {
  paper: "#edeee6",
  white: "#ffffff",
  dark: "#181c1c",
  transparent: "transparent",
};
const STATES = [
  ["idle", "Static"],
  ["thinking", "Thinking"],
];
function IconButton({ icon: Icon, label, ...props }) {
  return (
    <button className="icon-button" title={label} aria-label={label} {...props}>
      <Icon size={16} />
    </button>
  );
}
function Range({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  unit = "",
  display,
}) {
  return (
    <label className="range-control">
      <span>
        {label}
        <output>{display ?? `${value}${unit}`}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
function Select({ label, value, onChange, children }) {
  return (
    <label className="select-label">
      <span>{label}</span>
      <span className="select-wrap">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {children}
        </select>
        <ChevronDown size={14} />
      </span>
    </label>
  );
}
function Toggle({ label, checked, onChange, description }) {
  return (
    <label className="toggle-control">
      <span>
        {label}
        {description && <small>{description}</small>}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="switch" />
    </label>
  );
}
function download(blob, name) {
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function readSaved() {
  try {
    return JSON.parse(localStorage.getItem("idem-studies") || "[]")
      .map(migrateRecipe)
      .filter(Boolean);
  } catch {
    return [];
  }
}
function App() {
  const [recipe, setRecipe] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem("idem-current"));
      return migrateRecipe(v) || PRESETS[0];
    } catch {
      return PRESETS[0];
    }
  });
  const [saved, setSaved] = useState(readSaved),
    [collection, setCollection] = useState("Studies"),
    [tab, setTab] = useState("Compose"),
    [agentState, setAgentState] = useState("idle"),
    [selected, setSelected] = useState(null),
    [exportOpen, setExportOpen] = useState(false),
    [modal, setModal] = useState(null),
    [toast, setToast] = useState(""),
    [history, setHistory] = useState([]),
    [future, setFuture] = useState([]),
    [compareMotion, setCompareMotion] = useState(false);
  const uploadRef = useRef(null),
    toastTimer = useRef(null),
    currentRef = useRef(recipe);
  currentRef.current = recipe;
  const notify = (message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 3200);
  };
  function update(next) {
    const old = currentRef.current,
      value = typeof next === "function" ? next(old) : { ...old, ...next };
    setHistory((h) => [...h.slice(-49), old]);
    setFuture([]);
    setRecipe(value);
  }
  function undo() {
    if (!history.length) return;
    setFuture((f) => [recipe, ...f]);
    setRecipe(history.at(-1));
    setHistory((h) => h.slice(0, -1));
  }
  function redo() {
    if (!future.length) return;
    setHistory((h) => [...h, recipe]);
    setRecipe(future[0]);
    setFuture((f) => f.slice(1));
  }
  useEffect(() => {
    try {
      localStorage.setItem("idem-current", JSON.stringify(recipe));
    } catch {}
  }, [recipe]);
  useEffect(() => {
    try {
      localStorage.setItem("idem-studies", JSON.stringify(saved));
    } catch {
      notify("Browser storage is full. Export a recipe to keep it.");
    }
  }, [saved]);
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") {
        setModal(null);
        setExportOpen(false);
        setSelected(null);
      }
      if (e.target.closest("input,select,textarea,button,a")) return;
      if (e.code === "Space") {
        e.preventDefault();
        setAgentState((s) => (s === "thinking" ? "idle" : "thinking"));
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "z") {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  useEffect(() => {
    if (!modal && !exportOpen) return;
    const handler = (e) => {
      if (e.key !== "Tab") return;
      const root = document.querySelector(modal ? ".modal" : ".export-menu"),
        items = root?.querySelectorAll(
          'button:not(:disabled),input,select,[tabindex="0"]',
        );
      if (!items?.length) return;
      if (e.shiftKey && document.activeElement === items[0]) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (
        !e.shiftKey &&
        document.activeElement === items[items.length - 1]
      ) {
        e.preventDefault();
        items[0].focus();
      }
    };
    window.addEventListener("keydown", handler);
    document
      .querySelector(modal ? ".modal button" : ".export-menu button")
      ?.focus();
    return () => window.removeEventListener("keydown", handler);
  }, [modal, exportOpen]);
  const activeLayer = recipe.layers.find((l) => l.id === selected),
    isSaved = saved.some((s) => JSON.stringify(s) === JSON.stringify(recipe));
  function choose(value) {
    update(() => structuredClone(value));
    setSelected(null);
  }
  function shuffle() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    update((r) => ({
      ...r,
      seed,
      layers: makeLayers(seed, r.layers.length, r.palette),
    }));
    setSelected(null);
  }
  function editLayer(patch) {
    update((r) => ({
      ...r,
      layers: r.layers.map((l) => (l.id === selected ? { ...l, ...patch } : l)),
    }));
  }
  function addLayer() {
    if (recipe.layers.length >= 24) return;
    const l = {
      id: crypto.randomUUID(),
      shape: SHAPES[(recipe.layers.length + 3) % SHAPES.length],
      color: PALETTES[recipe.palette].colors[recipe.layers.length % 6],
      x: 0,
      y: 0,
      scale: 0.8,
      rotation: 0,
      opacity: 0.8,
      visible: true,
    };
    update((r) => ({ ...r, layers: [...r.layers, l] }));
    setSelected(l.id);
    setTab("Layers");
  }
  function save() {
    if (isSaved) {
      notify("This study is already in your collection.");
      return;
    }
    setSaved((s) => [structuredClone(recipe), ...s]);
    notify("Study saved to your collection.");
  }
  function changePalette(palette) {
    update((r) => ({
      ...r,
      palette,
      layers: r.layers.map((l, i) => ({
        ...l,
        color: PALETTES[palette].colors[i % 6],
      })),
    }));
  }
  function svgMarkup(animated = false) {
    return makeSvg(recipe, animated ? "thinking" : "idle");
  }
  async function exportArt(format) {
    setExportOpen(false);
    const name = `idem-${recipe.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${recipe.seed}`;
    if (format === "json") {
      download(
        new Blob([JSON.stringify(recipe, null, 2)], {
          type: "application/json",
        }),
        `${name}.json`,
      );
      notify("Editable recipe exported.");
      return;
    }
    if (format === "svg" || format === "animated") {
      download(
        new Blob([svgMarkup(format === "animated")], { type: "image/svg+xml" }),
        `${name}${format === "animated" ? "-animated" : ""}.svg`,
      );
      notify(
        format === "animated"
          ? "Animated SVG exported."
          : "Vector SVG exported.",
      );
      return;
    }
    const image = new Image(),
      url = URL.createObjectURL(
        new Blob([svgMarkup()], { type: "image/svg+xml" }),
      );
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 2048;
      const ctx = canvas.getContext("2d");
      if (recipe.background !== "transparent") {
        ctx.fillStyle = BACKGROUNDS[recipe.background];
        ctx.beginPath();
        ctx.arc(1024, 1024, 1024, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.drawImage(image, 0, 0, 2048, 2048);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => {
        if (blob) {
          download(blob, `${name}.png`);
          notify("2048 × 2048 PNG exported.");
        } else notify("Could not export PNG. Try SVG instead.");
      });
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      notify("Could not render PNG. Try SVG instead.");
    };
    image.src = url;
  }
  async function importRecipe(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 100000) throw Error();
      const value = migrateRecipe(JSON.parse(await file.text()));
      if (!value) throw Error();
      choose(value);
      notify("Recipe imported. Make it your own.");
    } catch {
      notify("Please choose a valid idem recipe JSON file.");
    }
  }
  async function copyRecipe() {
    try {
      await navigator.clipboard.writeText(JSON.stringify(recipe, null, 2));
      notify("Recipe copied to clipboard.");
    } catch {
      notify("Clipboard unavailable. Use Export recipe.");
    }
  }
  const list = collection === "Studies" ? PRESETS : saved;
  const stage = (
    <Mascot
      recipe={recipe}
      state={agentState}
      selected={selected}
      onSelect={(id) => {
        setSelected(id);
        setTab("Layers");
      }}
    />
  );
  return (
    <>
      <header className="app-header">
        <a className="brand" href="/" aria-label="idem shape studies">
          <img src="/brand/idem-lockup-ink.png" alt="idem" />
        </a>
        <span className="header-divider" />
        <span className="header-title">Shape studies</span>
        <span className="lab-tag">An identity in motion</span>
        <div className="header-actions">
          <button className="text-button" onClick={() => setModal("about")}>
            <Info size={15} />
            <span>About the experiment</span>
          </button>
          <button className="button" onClick={save}>
            <Bookmark size={15} fill={isSaved ? "currentColor" : "none"} />
            {isSaved ? "Saved" : "Save study"}
          </button>
          <div className="export-wrap">
            <button
              className="button primary"
              onClick={() => setExportOpen(!exportOpen)}
              aria-expanded={exportOpen}
            >
              <Download size={15} />
              Export
              <ChevronDown size={13} />
            </button>
            {exportOpen && (
              <>
                <div
                  className="dismiss-overlay"
                  onClick={() => setExportOpen(false)}
                />
                <div className="export-menu" role="menu">
                  {[
                    ["svg", "Static SVG", "Scalable, transparent vector"],
                    [
                      "animated",
                      "Animated SVG",
                      "Thinking pulse and rapid shape swaps",
                    ],
                    ["png", "PNG image", "2048 × 2048 · circular background"],
                    [
                      "json",
                      "Editable recipe",
                      "All shapes, colors, and settings",
                    ],
                  ].map(([format, title, desc]) => (
                    <button
                      role="menuitem"
                      key={format}
                      onClick={() => exportArt(format)}
                    >
                      <span>{title}</span>
                      <small>{desc}</small>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      <main>
        <div className="intro">
          <div>
            <div className="eyebrow">The idem mascot playground</div>
            <h1>Many shapes. A mind of its own.</h1>
          </div>
          <p>
            A small exploration of abstract identities.
            <br />
            Layer a little personality. See what comes alive.
          </p>
        </div>
        <div className="studio">
          <aside className="collection">
            <div className="panel-heading">
              <h2>Your starting points</h2>
              <IconButton
                icon={Grid2X2}
                label="Compare all studies"
                onClick={() => setModal("gallery")}
              />
            </div>
            <div
              className="collection-tabs"
              role="tablist"
              aria-label="Study collection"
            >
              {["Studies", "Saved"].map((c) => (
                <button
                  role="tab"
                  aria-selected={collection === c}
                  className={collection === c ? "active" : ""}
                  key={c}
                  onClick={() => setCollection(c)}
                >
                  {c}
                  <span>{c === "Studies" ? 12 : saved.length}</span>
                </button>
              ))}
            </div>
            <div className="study-grid">
              {list.map((s, i) => (
                <div className="study-item" key={`${s.seed}-${i}`}>
                  <button
                    className={`study-card ${s.seed === recipe.seed ? "active" : ""}`}
                    onClick={() => choose(s)}
                    aria-label={`Select ${s.name}`}
                    aria-pressed={s.seed === recipe.seed}
                  >
                    <MemoMascot recipe={s} small />
                    {s.seed === recipe.seed && (
                      <span className="selected-tick">
                        <Check size={10} />
                      </span>
                    )}
                  </button>
                  <span>{s.name}</span>
                  {collection === "Saved" && (
                    <IconButton
                      icon={X}
                      label={`Remove saved ${s.name}`}
                      onClick={() =>
                        setSaved((a) => a.filter((_, j) => i !== j))
                      }
                    />
                  )}
                </div>
              ))}
            </div>
            {list.length === 0 && (
              <div className="empty">
                <Bookmark size={22} />
                <p>Keep a happy accident.</p>
                <small>
                  Save a study and it will live here, in this browser.
                </small>
              </div>
            )}
            <div className="collection-footer">
              <button
                className="text-button"
                onClick={() => uploadRef.current.click()}
              >
                <Upload size={14} />
                Import a recipe
              </button>
              <span>Vector by nature. Unique by chance.</span>
            </div>
          </aside>
          <section
            className="canvas-panel"
            aria-label="Circular mascot preview"
          >
            <div className="canvas-toolbar">
              <span className="canvas-label">
                <span
                  className={`state-dot ${agentState === "thinking" ? "live" : ""}`}
                />
                {STATES.find((s) => s[0] === agentState)[1]}
              </span>
              <div>
                <IconButton
                  icon={Undo2}
                  label="Undo"
                  disabled={!history.length}
                  onClick={undo}
                />
                <IconButton
                  icon={Redo2}
                  label="Redo"
                  disabled={!future.length}
                  onClick={redo}
                />
                <span className="toolbar-divider" />
                <IconButton
                  icon={Maximize2}
                  label="Expand mascot"
                  onClick={() => setModal("canvas")}
                />
              </div>
            </div>
            <div className="art-stage">
              <div
                className={`mascot-disc bg-${recipe.background} ${recipe.glass ? "is-glass" : ""}`}
                style={{ backgroundColor: BACKGROUNDS[recipe.background] }}
              >
                {stage}
              </div>
            </div>
            <div className="art-caption">
              <div>
                <h2>{recipe.name}</h2>
                <p>
                  {STUDIES.find((s) => s.name === recipe.name)?.note ||
                    "A study of your own."}{" "}
                  <span>Seed {recipe.seed}</span>
                </p>
              </div>
              <button className="button shuffle-button" onClick={shuffle}>
                <Shuffle size={15} />
                New variation
              </button>
            </div>
            <div className="motion-player">
              <div className="player-top">
                <span>A thought, one layer at a time.</span>
                <button
                  className="text-button"
                  onClick={() =>
                    setAgentState((s) =>
                      s === "thinking" ? "idle" : "thinking",
                    )
                  }
                >
                  {agentState === "thinking" ? (
                    <Square size={13} />
                  ) : (
                    <Play size={14} />
                  )}
                  {agentState === "thinking"
                    ? "Stop thinking"
                    : "Start thinking"}
                  <kbd>space</kbd>
                </button>
              </div>
              <div
                className="state-picker"
                role="group"
                aria-label="Agent state"
              >
                {STATES.map(([state, label]) => (
                  <button
                    key={state}
                    className={agentState === state ? "active" : ""}
                    aria-pressed={agentState === state}
                    onClick={() => setAgentState(state)}
                  >
                    <span className={`state-symbol ${state}`}>
                      {state === "idle" ? <span /> : <span>•••</span>}
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>
          <aside className="inspector">
            <div
              className="inspector-tabs"
              role="tablist"
              aria-label="Mascot controls"
            >
              {[
                ["Compose", SlidersHorizontal],
                ["Motion", Activity],
                ["Layers", Layers],
              ].map(([name, Icon]) => (
                <button
                  role="tab"
                  key={name}
                  aria-selected={tab === name}
                  className={tab === name ? "active" : ""}
                  onClick={() => setTab(name)}
                >
                  <Icon size={14} />
                  {name}
                </button>
              ))}
            </div>
            <div className="inspector-body">
              {tab === "Compose" && (
                <>
                  <section className="control-section glass-settings">
                    <label className="glass-checkbox">
                      <input
                        type="checkbox"
                        checked={recipe.glass}
                        onChange={(e) => update({ glass: e.target.checked })}
                      />
                      <span>
                        Liquid glass
                        <small>
                          Clear center. Bent edges. Intense dispersion.
                        </small>
                      </span>
                    </label>
                    {recipe.glass && (
                      <div className="glass-optics">
                        <Range
                          label="Refraction"
                          value={recipe.glassRefraction}
                          unit="%"
                          onChange={(glassRefraction) =>
                            update({ glassRefraction })
                          }
                        />
                        <Range
                          label="Dispersion"
                          value={recipe.glassDispersion}
                          unit="%"
                          onChange={(glassDispersion) =>
                            update({ glassDispersion })
                          }
                        />
                        <Range
                          label="Bezel width"
                          value={recipe.glassBezel}
                          min={10}
                          max={48}
                          unit="%"
                          onChange={(glassBezel) => update({ glassBezel })}
                        />
                        <Range
                          label="Edge light"
                          value={recipe.glassShine}
                          unit="%"
                          onChange={(glassShine) => update({ glassShine })}
                        />
                      </div>
                    )}
                  </section>
                  <section className="control-section">
                    <div className="section-label">
                      <h3>Color story</h3>
                      <span>{PALETTES[recipe.palette].name}</span>
                    </div>
                    <div className="palette-colors">
                      {PALETTES[recipe.palette].colors.map((c, i) => (
                        <span style={{ background: c }} key={i} title={c} />
                      ))}
                    </div>
                    <div className="palette-options">
                      {PALETTES.map((p, i) => (
                        <button
                          key={p.name}
                          title={p.name}
                          aria-label={p.name}
                          aria-pressed={recipe.palette === i}
                          className={recipe.palette === i ? "active" : ""}
                          onClick={() => changePalette(i)}
                        >
                          <span className="palette-strip">
                            {p.colors.map((c, j) => (
                              <i style={{ background: c }} key={j} />
                            ))}
                          </span>
                          <span>{p.name}</span>
                          {recipe.palette === i && <Check size={13} />}
                        </button>
                      ))}
                    </div>
                  </section>
                  <section className="control-section">
                    <h3>Composition</h3>
                    <Range
                      label="Layers"
                      value={recipe.layers.length}
                      min={1}
                      max={24}
                      onChange={(count) => {
                        update((r) => ({
                          ...r,
                          layers:
                            count < r.layers.length
                              ? r.layers.slice(0, count)
                              : [
                                  ...r.layers,
                                  ...makeLayers(r.seed, count, r.palette).slice(
                                    r.layers.length,
                                  ),
                                ],
                        }));
                        setSelected(null);
                      }}
                    />
                    <Range
                      label="Spread"
                      value={recipe.spread}
                      onChange={(spread) => update({ spread })}
                      unit="%"
                    />
                    <Range
                      label="Scale"
                      min={50}
                      max={140}
                      value={recipe.scale}
                      unit="%"
                      onChange={(scale) => update({ scale })}
                    />
                    <Select
                      label="Layer blending"
                      value={recipe.blend}
                      onChange={(blend) => update({ blend })}
                    >
                      {[
                        "multiply",
                        "overlay",
                        "normal",
                        "screen",
                        "darken",
                        "difference",
                      ].map((b) => (
                        <option key={b} value={b}>
                          {b[0].toUpperCase() + b.slice(1)}
                        </option>
                      ))}
                    </Select>
                    <p className="control-hint">
                      Where shapes meet, new colors happen.
                    </p>
                  </section>
                  <section className="control-section">
                    <h3>Individual surfaces</h3>
                    <Select
                      label="Material treatment"
                      value={recipe.material}
                      onChange={(material) => update({ material })}
                    >
                      <option value="Mixed">Mixed materials</option>
                      {MATERIALS.map((material) => (
                        <option key={material}>{material}</option>
                      ))}
                    </Select>
                    <Range
                      label="Material amount"
                      value={recipe.materialIntensity}
                      min={20}
                      max={100}
                      unit="%"
                      onChange={(materialIntensity) =>
                        update({ materialIntensity })
                      }
                    />
                    <p className="control-hint">
                      Broken ink, transparent gaps, and individual print
                      effects. Override any layer in Layers.
                    </p>
                    <Range
                      label="Loose ink specks"
                      value={recipe.grain}
                      onChange={(grain) => update({ grain })}
                      unit="%"
                    />
                    <div className="background-field">
                      <span>Circle background</span>
                      <div>
                        {Object.entries(BACKGROUNDS).map(([key, color]) => (
                          <button
                            key={key}
                            title={key}
                            aria-label={`${key} circle background`}
                            aria-pressed={recipe.background === key}
                            className={`bg-swatch bg-${key} ${recipe.background === key ? "active" : ""}`}
                            style={{ backgroundColor: color }}
                            onClick={() => update({ background: key })}
                          >
                            {recipe.background === key && (
                              <Check
                                size={12}
                                color={key === "dark" ? "white" : "#202024"}
                              />
                            )}
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                </>
              )}
              {tab === "Motion" && (
                <>
                  <section className="control-section">
                    <h3>One pulse. Then a thought.</h3>
                    <p className="section-description">
                      Each layer dips, waits, then opens. Once all layers reach
                      110%, their shapes change rapidly, one at a time.
                    </p>
                    <div className="pulse-sequence">
                      <div>
                        <i />
                        <strong>100%</strong>
                        <small>Still</small>
                      </div>
                      <span>·</span>
                      <div>
                        <i />
                        <strong>85%</strong>
                        <small>Dip & wait</small>
                      </div>
                      <span>·</span>
                      <div>
                        <i />
                        <strong>110%</strong>
                        <small>Think</small>
                      </div>
                    </div>
                  </section>
                  <section className="control-section">
                    <h3>One layer after another</h3>
                    <Range
                      label="Layer delay"
                      value={recipe.layerDelay}
                      min={0}
                      max={60}
                      step={2}
                      unit=" ms"
                      onChange={(layerDelay) => update({ layerDelay })}
                    />
                    <Range
                      label="Entry pulse"
                      value={recipe.pulseDuration}
                      min={100}
                      max={500}
                      step={10}
                      unit=" ms"
                      onChange={(pulseDuration) => update({ pulseDuration })}
                    />
                    <Range
                      label="Shape change interval"
                      value={recipe.shapeInterval}
                      min={20}
                      max={160}
                      step={5}
                      unit=" ms"
                      onChange={(shapeInterval) => update({ shapeInterval })}
                    />
                    <Range
                      label="Stop beat"
                      value={recipe.stopHold}
                      min={20}
                      max={180}
                      step={10}
                      unit=" ms"
                      onChange={(stopHold) => update({ stopHold })}
                    />
                    <Range
                      label="Return to rest"
                      value={recipe.returnDuration}
                      min={100}
                      max={500}
                      step={10}
                      unit=" ms"
                      onChange={(returnDuration) => update({ returnDuration })}
                    />
                    <p className="control-hint">
                      One layer changes per tick. Lower intervals mean faster
                      thinking. Timing changes replay the entry pulse.
                    </p>
                  </section>
                  <section className="motion-note">
                    <Activity size={17} />
                    <p>
                      On stop, the vectors settle first and hold at 110%. Only
                      then does the staggered spring return to 100% begin.
                      Reduced motion follows your system preference.
                    </p>
                  </section>
                </>
              )}
              {tab === "Layers" && (
                <>
                  <div className="section-label">
                    <h3>The parts of a whole</h3>
                    <span>{recipe.layers.length} layers</span>
                  </div>
                  <p className="section-description">
                    Select a layer here or on the canvas. The top row sits in
                    front.
                  </p>
                  <div className="layer-list">
                    {[...recipe.layers].reverse().map((l, i) => (
                      <div
                        key={l.id}
                        className={`layer-row ${selected === l.id ? "active" : ""}`}
                      >
                        <button
                          className="layer-select"
                          onClick={() => setSelected(l.id)}
                        >
                          <span
                            className="layer-color"
                            style={{ background: l.color }}
                          />
                          <span>{l.shape}</span>
                          <small>
                            {String(recipe.layers.length - i).padStart(2, "0")}
                          </small>
                        </button>
                        <IconButton
                          icon={l.visible ? Eye : EyeOff}
                          label={`${l.visible ? "Hide" : "Show"} ${l.shape} layer`}
                          onClick={() =>
                            update((r) => ({
                              ...r,
                              layers: r.layers.map((a) =>
                                a.id === l.id
                                  ? { ...a, visible: !a.visible }
                                  : a,
                              ),
                            }))
                          }
                        />
                      </div>
                    ))}
                  </div>
                  <button
                    className="button add-layer"
                    onClick={addLayer}
                    disabled={recipe.layers.length >= 24}
                  >
                    <Plus size={14} />
                    Add a shape
                  </button>
                  {activeLayer && (
                    <section className="layer-editor">
                      <div className="section-label">
                        <h3>Edit {activeLayer.shape.toLowerCase()}</h3>
                        <div>
                          <IconButton
                            icon={ChevronUp}
                            label="Bring layer forward"
                            disabled={recipe.layers.at(-1).id === selected}
                            onClick={() =>
                              update((r) => {
                                const a = [...r.layers],
                                  i = a.findIndex((l) => l.id === selected);
                                [a[i], a[i + 1]] = [a[i + 1], a[i]];
                                return { ...r, layers: a };
                              })
                            }
                          />
                          <IconButton
                            icon={ChevronDown}
                            label="Send layer backward"
                            disabled={recipe.layers[0].id === selected}
                            onClick={() =>
                              update((r) => {
                                const a = [...r.layers],
                                  i = a.findIndex((l) => l.id === selected);
                                [a[i], a[i - 1]] = [a[i - 1], a[i]];
                                return { ...r, layers: a };
                              })
                            }
                          />
                          <IconButton
                            icon={Trash2}
                            label="Delete layer"
                            disabled={recipe.layers.length <= 1}
                            onClick={() => {
                              update((r) => ({
                                ...r,
                                layers: r.layers.filter(
                                  (l) => l.id !== selected,
                                ),
                              }));
                              setSelected(null);
                            }}
                          />
                        </div>
                      </div>
                      <Select
                        label="Shape"
                        value={activeLayer.shape}
                        onChange={(shape) => editLayer({ shape })}
                      >
                        {SHAPES.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </Select>
                      <Select
                        label="Material"
                        value={activeLayer.material || "inherit"}
                        onChange={(material) => editLayer({ material })}
                      >
                        <option value="inherit">Follow composition</option>
                        {MATERIALS.map((material) => (
                          <option key={material}>{material}</option>
                        ))}
                      </Select>
                      <label className="color-field">
                        <span>Color</span>
                        <input
                          aria-label="Layer color"
                          type="color"
                          value={activeLayer.color}
                          onChange={(e) => editLayer({ color: e.target.value })}
                        />
                        <code>{activeLayer.color.toUpperCase()}</code>
                      </label>
                      <Select
                        label="Blend mode"
                        value={activeLayer.blend || "inherit"}
                        onChange={(blend) => editLayer({ blend })}
                      >
                        <option value="inherit">Follow composition</option>
                        {[
                          "multiply",
                          "overlay",
                          "normal",
                          "screen",
                          "darken",
                          "difference",
                        ].map((blend) => (
                          <option key={blend} value={blend}>
                            {blend[0].toUpperCase() + blend.slice(1)}
                          </option>
                        ))}
                      </Select>
                      <Range
                        label="Opacity"
                        value={Math.round(activeLayer.opacity * 100)}
                        unit="%"
                        onChange={(v) => editLayer({ opacity: v / 100 })}
                      />
                      <Range
                        label="Rotation"
                        value={activeLayer.rotation}
                        min={-180}
                        max={360}
                        unit="°"
                        onChange={(rotation) => editLayer({ rotation })}
                      />
                      <Range
                        label="Size"
                        value={Math.round(activeLayer.scale * 100)}
                        min={10}
                        max={200}
                        unit="%"
                        onChange={(v) => editLayer({ scale: v / 100 })}
                      />
                      <Range
                        label="Horizontal"
                        value={Math.round(activeLayer.x)}
                        min={-160}
                        max={160}
                        onChange={(x) => editLayer({ x })}
                      />
                      <Range
                        label="Vertical"
                        value={Math.round(activeLayer.y)}
                        min={-160}
                        max={160}
                        onChange={(y) => editLayer({ y })}
                      />
                    </section>
                  )}
                </>
              )}
            </div>
            <div className="inspector-footer">
              <button
                className="text-button"
                onClick={() => {
                  choose(
                    PRESETS.find((s) => s.name === recipe.name) || PRESETS[0],
                  );
                  notify("Back to the original study.");
                }}
              >
                <RotateCcw size={13} />
                Reset study
              </button>
              <button
                className="text-button"
                onClick={copyRecipe}
                title="Copy editable recipe"
              >
                <Copy size={13} />
              </button>
            </div>
          </aside>
        </div>
        <section className="context-section">
          <div className="context-heading">
            <div>
              <h2>A small presence, wherever it’s thinking.</h2>
              <p>
                Same character. Different moments. Previewed at real interface
                sizes.
              </p>
            </div>
            <span className="context-note">Made for many minds at once</span>
          </div>
          <div className="context-previews">
            <div className="context-card agent-list">
              {[
                [
                  "Research agent",
                  "Looking for the useful details",
                  agentState,
                  recipe,
                ],
                [
                  "Writing agent",
                  "Finding the right words",
                  agentState,
                  PRESETS[6],
                ],
                [
                  "Planning agent",
                  "Everything in its place",
                  "idle",
                  PRESETS[4],
                ],
              ].map(([name, desc, state, r]) => (
                <div className="agent-row" key={name}>
                  <MemoMascot recipe={r} state={state} small />
                  <div>
                    <strong>{name}</strong>
                    <span>{desc}</span>
                  </div>
                  {state === "idle" ? (
                    <Check size={14} />
                  ) : (
                    <span className="mini-ellipsis">···</span>
                  )}
                </div>
              ))}
            </div>
            <div className="context-card chat-preview">
              <div className="chat-agent">
                <MemoMascot recipe={recipe} state={agentState} small />
                <span>
                  idem
                  <span className="chat-state">
                    {agentState === "idle"
                      ? "Ready when you are"
                      : "Thinking with you"}
                  </span>
                </span>
              </div>
              <p>
                {agentState === "idle"
                  ? "A little space for the next idea."
                  : "Pulling a few threads together. There’s something interesting here."}
              </p>
              <div
                className={`thinking-line ${agentState === "idle" ? "still" : ""}`}
              >
                <span />
                <span />
                <span />
              </div>
            </div>
            <div className="context-card size-preview">
              <div className="size-row">
                {[24, 32, 48, 72].map((size) => (
                  <div key={size}>
                    <div className="size-box">
                      <MemoMascot
                        recipe={recipe}
                        state={agentState}
                        small
                        className={`size-${size}`}
                      />
                    </div>
                    <span>{size} px</span>
                  </div>
                ))}
              </div>
              <p>Personality, even in the small things.</p>
            </div>
          </div>
        </section>
        <footer className="page-footer">
          <span>
            idem <span> / </span> A study in becoming.
          </span>
          <span>SVG shapes · Layered color · A little happy accident</span>
          <button className="text-button" onClick={() => setModal("about")}>
            Behind the shapes <Plus size={13} />
          </button>
        </footer>
      </main>
      <input
        type="file"
        accept="application/json,.json"
        ref={uploadRef}
        onChange={importRecipe}
        hidden
      />
      {toast && (
        <div className="toast" role="status">
          <Check size={15} />
          {toast}
        </div>
      )}
      {modal && (
        <div className="modal-backdrop" onClick={() => setModal(null)}>
          <section
            className={`modal ${modal === "gallery" ? "gallery-modal" : ""} ${modal === "canvas" ? "canvas-modal" : ""}`}
            role="dialog"
            aria-modal="true"
            aria-label={
              modal === "gallery"
                ? "Compare studies"
                : modal === "canvas"
                  ? "Expanded circular mascot"
                  : "About shape studies"
            }
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-heading">
              <div>
                <h2>
                  {modal === "gallery"
                    ? "A family of possibilities."
                    : modal === "canvas"
                      ? recipe.name
                      : "Many shapes. One idem."}
                </h2>
                <p>
                  {modal === "gallery"
                    ? "Twelve starting points. Follow the one that feels like something."
                    : modal === "canvas"
                      ? "A closer look at your current study."
                      : "An experiment in giving abstract agents a little presence."}
                </p>
              </div>
              <IconButton
                icon={X}
                label="Close dialog"
                onClick={() => setModal(null)}
              />
            </div>
            {modal === "gallery" ? (
              <>
                <Toggle
                  label="Preview thinking motion"
                  checked={compareMotion}
                  onChange={setCompareMotion}
                />
                <div className="gallery-grid">
                  {PRESETS.map((s) => (
                    <button
                      key={s.name}
                      onClick={() => {
                        choose(s);
                        setModal(null);
                      }}
                    >
                      <MemoMascot
                        recipe={s}
                        state={compareMotion ? "thinking" : "idle"}
                        small
                      />
                      <strong>{s.name}</strong>
                      <span>{STUDIES.find((x) => x.name === s.name).note}</span>
                    </button>
                  ))}
                </div>
              </>
            ) : modal === "canvas" ? (
              <div className="expanded-stage">
                <div
                  className={`mascot-disc bg-${recipe.background} ${recipe.glass ? "is-glass" : ""}`}
                  style={{ backgroundColor: BACKGROUNDS[recipe.background] }}
                >
                  <Mascot recipe={recipe} state={agentState} />
                </div>
                <button
                  className="button"
                  onClick={() =>
                    setAgentState((s) =>
                      s === "thinking" ? "idle" : "thinking",
                    )
                  }
                >
                  {agentState === "thinking" ? (
                    <Square size={13} />
                  ) : (
                    <Play size={14} />
                  )}
                  {agentState === "thinking"
                    ? "Stop thinking"
                    : "Start thinking"}
                </button>
              </div>
            ) : (
              <div className="about-content">
                <div className="about-art">
                  <Mascot recipe={PRESETS[0]} state="thinking" />
                </div>
                <p>
                  Part collage, part overprint, part happy accident. Abstract
                  vector shapes overlap to make a unique identity for every
                  agent. Their movement gives a quiet sense that something is
                  happening.
                </p>
                <p>
                  The typography comes from idem’s Literatura Past and ABC
                  Areal. Vivid print palettes meet Electric ink, Acid bloom,
                  Laser violet, and Hot signal. Individual layers carry
                  punctures, bitmap gaps, dry ink, halftones, overprint, etched
                  scratches, and neon edges.
                </p>
                <p>
                  Try Multiply for the feel of ink on paper, or Overlay to let
                  the layers catch light. Every study is reproducible from its
                  seed; individual edits live in the recipe.
                </p>
                <div className="about-shortcuts">
                  <span>
                    <kbd>space</kbd> Start / stop thinking
                  </span>
                  <span>
                    <kbd>⌘ Z</kbd> Undo
                  </span>
                  <span>
                    <kbd>esc</kbd> Close
                  </span>
                </div>
                <small>
                  Saved studies stay in this browser. Export a recipe to keep or
                  share an editable copy. SVG exports have a transparent
                  background; PNG keeps your chosen circular background.
                  Animated SVG plays when opened as an image or in a browser.
                </small>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
