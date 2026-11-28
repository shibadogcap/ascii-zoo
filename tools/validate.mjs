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
    if (fs.existsSync(cand)) {
      return import(pathToFileURL(cand).href);
    }
  }
  return import("ascii-engine");
}

function readJsonSafe(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function listDirsSorted(parent) {
  if (!fs.existsSync(parent)) return [];
  return fs
    .readdirSync(parent, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

async function main() {
  const engine = await loadEngine();
  const { validateAnimalSpec, validateBackgroundSpec } = engine;
  if (typeof validateAnimalSpec !== "function" || typeof validateBackgroundSpec !== "function") {
    throw new Error("ascii-engine does not export validateAnimalSpec / validateBackgroundSpec");
  }

  let total = 0;
  const failures = [];

  for (const name of listDirsSorted(path.join(ROOT_DIR, "animals"))) {
    const file = path.join(ROOT_DIR, "animals", name, "animal.json");
    if (!fs.existsSync(file)) {
      failures.push(`animals/${name}: missing animal.json`);
      continue;
    }
    total++;
    try {
      const data = readJsonSafe(file);
      const res = validateAnimalSpec(data);
      if (!res.ok) {
        failures.push(`animals/${name}/animal.json:\n  - ${res.errors.join("\n  - ")}`);
      } else if (data.id !== name) {
        failures.push(`animals/${name}/animal.json: id "${data.id}" must match directory "${name}"`);
      }
    } catch (err) {
      failures.push(`animals/${name}/animal.json: ${err.message}`);
    }
  }

  for (const name of listDirsSorted(path.join(ROOT_DIR, "backgrounds"))) {
    const file = path.join(ROOT_DIR, "backgrounds", name, "background.json");
    if (!fs.existsSync(file)) {
      failures.push(`backgrounds/${name}: missing background.json`);
      continue;
    }
    total++;
    try {
      const data = readJsonSafe(file);
      const res = validateBackgroundSpec(data);
      if (!res.ok) {
        failures.push(`backgrounds/${name}/background.json:\n  - ${res.errors.join("\n  - ")}`);
      } else if (data.id !== name) {
        failures.push(`backgrounds/${name}/background.json: id "${data.id}" must match directory "${name}"`);
      }
    } catch (err) {
      failures.push(`backgrounds/${name}/background.json: ${err.message}`);
    }
  }

  const tplDir = path.join(ROOT_DIR, "templates");
  if (fs.existsSync(tplDir)) {
    for (const file of fs.readdirSync(tplDir).sort()) {
      const full = path.join(tplDir, file);
      if (file.endsWith(".animal.json")) {
        total++;
        const data = readJsonSafe(full);
        const res = validateAnimalSpec(data);
        if (!res.ok) failures.push(`templates/${file}:\n  - ${res.errors.join("\n  - ")}`);
      } else if (file.endsWith(".background.json")) {
        total++;
        const data = readJsonSafe(full);
        const res = validateBackgroundSpec(data);
        if (!res.ok) failures.push(`templates/${file}:\n  - ${res.errors.join("\n  - ")}`);
      }
    }
  }

  for (const schemaName of ["animal.schema.json", "background.schema.json"]) {
    const p = path.join(ROOT_DIR, "schemas", schemaName);
    if (!fs.existsSync(p)) {
      failures.push(`schemas/${schemaName}: missing`);
    } else {
      try {
        readJsonSafe(p);
      } catch (err) {
        failures.push(`schemas/${schemaName}: invalid JSON (${err.message})`);
      }
    }
  }

  if (failures.length > 0) {
    console.error(`Validation failed (${failures.length} issues across ${total} specs):\n`);
    for (const f of failures) console.error(f);
    process.exit(1);
  }
  console.log(`Validated ${total} specs and 2 schemas cleanly.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
