#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const TOOLS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(TOOLS_DIR, "..");

async function loadEngine() {
  const candidates = [
    process.env.ASCII_ENGINE_JS,
    path.resolve(ROOT_DIR, "../ascii-engine/packages/ts/dist/index.js"),
  ].filter(Boolean);
  for (const cand of candidates) {
    if (fs.existsSync(cand)) return import(pathToFileURL(cand).href);
  }
  return import("ascii-engine");
}

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}

function loadZooFromDisk(engine) {
  const bgDir = path.join(ROOT_DIR, "backgrounds");
  if (fs.existsSync(bgDir)) {
    for (const d of fs.readdirSync(bgDir).sort()) {
      const f = path.join(bgDir, d, "background.json");
      if (fs.existsSync(f)) engine.registerBackgroundSpec(readJson(f));
    }
  }
  const anDir = path.join(ROOT_DIR, "animals");
  if (fs.existsSync(anDir)) {
    for (const d of fs.readdirSync(anDir).sort()) {
      const f = path.join(anDir, d, "animal.json");
      if (fs.existsSync(f)) engine.registerAnimalSpec(readJson(f));
    }
  }
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildContactSheetSvg(engine, { animal, variantFilter, theme, size }) {
  const speciesList = engine.listCharacterSpecies();
  const def = speciesList.find((s) => s.id === animal);
  const rawPath = path.join(ROOT_DIR, "animals", animal, "animal.json");
  const rawSpec = fs.existsSync(rawPath) ? readJson(rawPath) : null;
  const variants = variantFilter
    ? [variantFilter]
    : def && def.variants.length > 0
      ? def.variants
      : ["default"];

  const gaitMode = rawSpec?.rig?.quadruped?.gait?.mode;
  const hasHop = def?.behaviors?.includes("hop") || rawSpec?.behavior?.supported?.includes("hop");
  const activeBehavior = gaitMode === "bound" || hasHop ? "hop" : "zoomies";
  const activeFrames = gaitMode === "bound" || hasHop ? 5 : 10;
  const baseBeh = rawSpec?.behavior?.default || "trot";

  const columns = [
    { title: "Side", heading: 0.22, behavior: baseBeh, frames: 0 },
    { title: "3/4 Front", heading: 0.85, behavior: baseBeh, frames: 0 },
    { title: "Front", heading: 1.57, behavior: baseBeh, frames: 0 },
    { title: "Sit", heading: 0.35, behavior: "sit", frames: 0 },
    { title: activeBehavior === "hop" ? "Bound/Hop" : "Active", heading: 0.22, behavior: activeBehavior, frames: activeFrames },
    { title: "Nap", heading: 0.35, behavior: "nap", frames: 0 },
  ];

  const pCols = 52;
  const pRows = 18;
  const fontSize = 11;
  const gap = 10;
  const headerH = 28;
  const rowLabelW = 110;
  const cellLabelH = 18;
  const timeStr = theme === "night" ? "21:00" : theme === "sunset" ? "16:30" : theme === "morning" ? "06:35" : "12:15";

  let panelW = 360;
  let panelH = 256;
  const panels = [];

  for (let r = 0; r < variants.length; r++) {
    const vr = variants[r];
    for (let c = 0; c < columns.length; c++) {
      const colSpec = columns[c];
      const scene = engine.createHeadlessScene({
        cols: pCols,
        rows: pRows,
        species: animal,
        variant: vr,
        background: "blank",
        theme,
        weather: "clear",
        behavior: colSpec.behavior,
        heading: colSpec.heading,
        size,
        seed: 1,
        still: true,
        time: timeStr,
      });
      if (colSpec.frames > 0) scene.step(1 / 15, colSpec.frames);
      scene.render();
      const rawSvg = scene.toSvg({ fontSize });
      scene.destroy();

      const mSize = rawSvg.match(/width="(\d+)" height="(\d+)"/);
      if (mSize) {
        panelW = Number(mSize[1]);
        panelH = Number(mSize[2]);
      }
      const nestedSvg = rawSvg.replace(/^<svg\s+/, "__ATTRS__");
      panels.push({ r, c, vr, nestedSvg, colTitle: colSpec.title });
    }
  }

  const totalW = rowLabelW + columns.length * (panelW + gap) + gap;
  const totalH = headerH + variants.length * (cellLabelH + panelH + gap) + gap;
  const isDark = theme === "night" || theme === "sunset";
  const sheetBg = isDark ? "#0d111a" : "#eceae2";
  const textFg = isDark ? "#dfe5f0" : "#1f242c";
  const subFg = isDark ? "#8d98b0" : "#626a75";

  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" shape-rendering="crispEdges">`,
    `  <title>${escapeXml(`${animal} contact sheet (${theme}, size=${size.toFixed(2)})`)}</title>`,
    `  <rect width="100%" height="100%" fill="${sheetBg}"/>`,
    `  <text x="${gap}" y="19" fill="${textFg}" font-family="'IBM Plex Mono', ui-monospace, monospace" font-size="13" font-weight="500">${escapeXml(`${animal} — ${variants.length} variants × ${columns.length} poses (${theme}, size=${size.toFixed(2)})`)}</text>`,
  ];

  for (const p of panels) {
    const px = rowLabelW + gap + p.c * (panelW + gap);
    const py = headerH + p.r * (cellLabelH + panelH + gap);
    if (p.c === 0) {
      const varJa = rawSpec?.variants?.[p.vr]?.label?.ja;
      const vLabel = varJa ? `${p.vr} (${varJa})` : p.vr;
      out.push(
        `  <text x="${gap}" y="${py + cellLabelH + Math.round(panelH * 0.5)}" fill="${textFg}" font-family="'IBM Plex Mono', ui-monospace, 'Noto Sans Mono CJK JP', monospace" font-size="12" font-weight="500">${escapeXml(vLabel)}</text>`,
      );
    }
    if (p.r === 0) {
      out.push(
        `  <text x="${px + 4}" y="${py + 13}" fill="${subFg}" font-family="'IBM Plex Mono', ui-monospace, monospace" font-size="11">${escapeXml(p.colTitle)}</text>`,
      );
    }
    const placed = p.nestedSvg.replace("__ATTRS__", `<svg x="${px}" y="${py + cellLabelH}" `);
    out.push(placed);
  }

  out.push("</svg>");
  return out.join("\n");
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(
      "Usage: node tools/preview.mjs [options]\n" +
        "  --animal=ID          --variant=ID\n" +
        "  --background=ID      --theme=day|night|sunset|morning|light\n" +
        "  --weather=clear|cloudy|rain|snow\n" +
        "  --behavior=trot|sit|nap|sniff|stretch|zoomies|hop\n" +
        "  --cast=sp:var,sp:var --heading=RAD      --size=FLOAT\n" +
        "  --file=PATH          custom animal JSON file\n" +
        "  --bg-file=PATH       custom background JSON file\n" +
        "  --svg=PATH           write color SVG preview to PATH\n" +
        "  --sheet=PATH         write variants × poses SVG contact sheet to PATH\n" +
        "  --cols=84 --rows=26  --frames=20 --ansi",
    );
    return;
  }

  const engine = await loadEngine();
  loadZooFromDisk(engine);

  let animal;
  let variant;
  let background;
  let theme = "day";
  let weather = "clear";
  let behavior;
  let cast;
  let heading;
  let size;
  let cols = 84;
  let rows = 26;
  let frames = 20;
  let ansi = false;
  let style;
  let svgOut;
  let sheetOut;

  for (const a of args) {
    if (a === "--ansi") ansi = true;
    else if (a.startsWith("--animal=")) animal = a.slice("--animal=".length);
    else if (a.startsWith("--species=")) animal = a.slice("--species=".length);
    else if (a.startsWith("--variant=")) variant = a.slice("--variant=".length);
    else if (a.startsWith("--coat=")) variant = a.slice("--coat=".length);
    else if (a.startsWith("--background=")) background = a.slice("--background=".length);
    else if (a.startsWith("--theme=")) theme = a.slice("--theme=".length);
    else if (a.startsWith("--weather=")) weather = a.slice("--weather=".length);
    else if (a.startsWith("--behavior=")) behavior = a.slice("--behavior=".length);
    else if (a.startsWith("--style=")) style = a.slice("--style=".length);
    else if (a.startsWith("--cols=")) cols = Math.max(20, parseInt(a.slice("--cols=".length), 10) || 84);
    else if (a.startsWith("--rows=")) rows = Math.max(8, parseInt(a.slice("--rows=".length), 10) || 26);
    else if (a.startsWith("--frames=")) frames = Math.max(0, parseInt(a.slice("--frames=".length), 10) || 0);
    else if (a.startsWith("--heading=")) heading = parseFloat(a.slice("--heading=".length));
    else if (a.startsWith("--size=")) {
      const n = parseFloat(a.slice("--size=".length));
      if (Number.isFinite(n)) size = Math.max(0.3, Math.min(3.0, n));
    } else if (a.startsWith("--svg=")) svgOut = a.slice("--svg=".length);
    else if (a.startsWith("--sheet=")) sheetOut = a.slice("--sheet=".length);
    else if (a.startsWith("--cast=")) {
      cast = a
        .slice("--cast=".length)
        .split(",")
        .filter(Boolean)
        .map((tok, i, arr) => {
          const [sp, vr] = tok.split(":");
          const n = arr.length;
          return {
            species: sp,
            variant: vr || undefined,
            x: n === 1 ? 0.52 : 0.25 + ((i + 0.5) / n) * 0.5,
            lane: n === 1 ? 0.58 : 0.5 + (i / Math.max(1, n - 1)) * 0.2,
            facing: i % 2 === 0 ? 1 : -1,
            behavior,
          };
        });
    } else if (a.startsWith("--file=")) {
      const spec = readJson(path.resolve(a.slice("--file=".length)));
      engine.registerAnimalSpec(spec);
      if (!animal) animal = spec.id;
    } else if (a.startsWith("--bg-file=")) {
      const spec = readJson(path.resolve(a.slice("--bg-file=".length)));
      engine.registerBackgroundSpec(spec);
      if (!background) background = spec.id;
    }
  }

  if (sheetOut) {
    const sp = animal ?? "shiba";
    const sheetSvg = buildContactSheetSvg(engine, {
      animal: sp,
      variantFilter: variant,
      theme,
      size: size ?? 1.45,
    });
    const abs = path.resolve(sheetOut);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, sheetSvg, "utf8");
    console.log(abs);
    return;
  }

  const scene = engine.createHeadlessScene({
    cols,
    rows,
    species: animal ?? "shiba",
    variant,
    background: background ?? "outdoor",
    cast,
    theme,
    weather,
    behavior,
    heading,
    size,
    characterStyle: style,
    seed: 1,
    still: true,
    time: theme === "night" ? "21:00" : theme === "sunset" ? "16:30" : theme === "morning" ? "06:35" : "12:15",
  });

  if (frames > 0) scene.step(1 / 15, frames);
  scene.render();
  if (svgOut) {
    const abs = path.resolve(svgOut);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    const title = `${animal ?? "shiba"}${variant ? ` (${variant})` : ""} [${theme}]`;
    fs.writeFileSync(abs, scene.toSvg({ fontSize: 13, title }), "utf8");
    console.log(abs);
  } else {
    console.log(ansi ? scene.toAnsiText() : scene.toPlainText());
  }
  scene.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
