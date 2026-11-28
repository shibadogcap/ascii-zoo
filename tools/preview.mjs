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

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(
      "Usage: node tools/preview.mjs [options]\n" +
        "  --animal=ID          --variant=ID\n" +
        "  --background=ID      --theme=day|night|sunset|morning|light\n" +
        "  --weather=clear|cloudy|rain|snow\n" +
        "  --behavior=trot|sit|nap|sniff|stretch|zoomies|hop\n" +
        "  --cast=sp:var,sp:var --heading=RAD\n" +
        "  --file=PATH          custom animal JSON file\n" +
        "  --bg-file=PATH       custom background JSON file\n" +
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
  let cols = 84;
  let rows = 26;
  let frames = 20;
  let ansi = false;
  let style;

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
    characterStyle: style,
    seed: 1,
    still: true,
    time: theme === "night" ? "21:00" : theme === "sunset" ? "16:30" : theme === "morning" ? "06:35" : "12:15",
  });

  if (frames > 0) scene.step(1 / 15, frames);
  scene.render();
  console.log(ansi ? scene.toAnsiText() : scene.toPlainText());
  scene.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
