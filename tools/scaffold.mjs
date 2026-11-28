#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TOOLS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(TOOLS_DIR, "..");
const ID_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;

function usage() {
  console.log(
    "Usage:\n" +
      "  node tools/scaffold.mjs animal <id> [--locomotion=quadruped|biped|swim|hover] [--ja=NAME] [--force]\n" +
      "  node tools/scaffold.mjs background <id> [--ja=NAME] [--force]",
  );
}

function titleCase(id) {
  return id
    .split(/[_-]+/)
    .filter(Boolean)
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(" ");
}

function ensureInside(baseDir, targetPath) {
  const rel = path.relative(baseDir, targetPath);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new Error(`Unsafe target path outside base directory: ${targetPath}`);
  }
}

function main() {
  const args = process.argv.slice(2);
  if (args.length < 2 || args.includes("--help") || args.includes("-h")) {
    usage();
    process.exit(args.includes("--help") || args.includes("-h") ? 0 : 1);
  }

  const kind = args[0];
  const id = args[1];
  if (!ID_RE.test(id)) {
    console.error(`Invalid ID "${id}": must match ^[a-z0-9][a-z0-9_-]{0,31}$`);
    process.exit(1);
  }

  let locomotion = "quadruped";
  let jaLabel = "";
  let force = false;
  for (const a of args.slice(2)) {
    if (a.startsWith("--locomotion=")) locomotion = a.slice("--locomotion=".length);
    else if (a.startsWith("--ja=")) jaLabel = a.slice("--ja=".length);
    else if (a === "--force") force = true;
  }

  if (kind === "animal") {
    if (!["quadruped", "biped", "swim", "hover"].includes(locomotion)) {
      console.error(`Invalid locomotion "${locomotion}": expected quadruped|biped|swim|hover`);
      process.exit(1);
    }
    const tplPath = path.join(ROOT_DIR, "templates", `${locomotion}.animal.json`);
    const spec = JSON.parse(fs.readFileSync(tplPath, "utf8"));
    spec.id = id;
    spec.label = jaLabel ? { en: titleCase(id), ja: jaLabel } : { en: titleCase(id) };
    spec.description = `${titleCase(id)} generated from ${locomotion} template.`;

    const outDir = path.join(ROOT_DIR, "animals", id);
    ensureInside(path.join(ROOT_DIR, "animals"), outDir);
    const outFile = path.join(outDir, "animal.json");
    if (fs.existsSync(outFile) && !force) {
      console.error(`Refusing to overwrite existing ${outFile} (pass --force to overwrite).`);
      process.exit(1);
    }
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outFile, `${JSON.stringify(spec, null, 2)}\n`, "utf8");
    console.log(`Created ${path.relative(ROOT_DIR, outFile)}`);
    return;
  }

  if (kind === "background") {
    const tplPath = path.join(ROOT_DIR, "templates", "scene.background.json");
    const spec = JSON.parse(fs.readFileSync(tplPath, "utf8"));
    spec.id = id;
    spec.label = jaLabel ? { en: titleCase(id), ja: jaLabel } : { en: titleCase(id) };
    spec.description = `${titleCase(id)} generated from scene background template.`;

    const outDir = path.join(ROOT_DIR, "backgrounds", id);
    ensureInside(path.join(ROOT_DIR, "backgrounds"), outDir);
    const outFile = path.join(outDir, "background.json");
    if (fs.existsSync(outFile) && !force) {
      console.error(`Refusing to overwrite existing ${outFile} (pass --force to overwrite).`);
      process.exit(1);
    }
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(outFile, `${JSON.stringify(spec, null, 2)}\n`, "utf8");
    console.log(`Created ${path.relative(ROOT_DIR, outFile)}`);
    return;
  }

  console.error(`Unknown target type "${kind}": expected "animal" or "background"`);
  process.exit(1);
}

main();
