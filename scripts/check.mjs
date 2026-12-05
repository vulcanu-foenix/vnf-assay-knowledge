// The shared knowledge of Assay, checked for shape: the language registry, checks made from local tools (with their
// starter configs) and data adapters. Assay checks each contribution more deeply before it is sent (the manifest
// schema, the license policy, the parsers); this script keeps what is merged consistent.
//
//   node scripts/check.mjs           # exit 1 on problems
//   node scripts/check.mjs format    # write every JSON file as JSON.stringify(value, null, 2)

import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const bad = (where, why) => problems.push(`${where}: ${why}`);
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

const ID = /^[a-z0-9][a-z0-9.+#-]{0,40}$/;
const CHECK_ID = /^[a-z0-9][a-z0-9-]{0,40}$/;
const LAYERS = ["fe", "be", "db", "ops", "sec", "all", "test", "legal"];
const KINDS = ["code", "data", "build", "docs", "tpl", "shader"];
const SCOPES = ["files", "dir"];
const PARSERS = ["exit", "sarif", "checkstyle", "json", "regex"];
const MODES = ["off", "report", "block"];
const STAGES = ["building", "precommit", "ci", "release"];
const SEVERITIES = ["error", "warning", "info"];
const NAMINGS = ["as-is", "camel-snake", "pascal-snake"];
const MANIFEST = {
  id: "string",
  name: "string",
  languages: "list",
  features: "list",
  scope: "string",
  run: "list",
  parser: "string",
  map: "string",
  pattern: "string",
  severity: "string",
  config: "string",
  config_arg: "list",
  license: "string",
  upstream: "string",
  install: "string",
  install_with: "string",
  package: "string",
  from: "string",
  recipe: "string",
  building: "string",
  precommit: "string",
  ci: "string",
  release: "string",
};
const REQUIRED = ["id", "name", "languages", "features", "scope", "run", "parser", "license"];
const ADAPTER = ["id", "language", "library", "store", "write", "read", "naming"];
// a path of somebody's machine: a drive letter, a home folder or a root
const ABSOLUTE = /(^|["'\s=])([A-Za-z]:[\\/]|\/(home|Users|root)\/|\\\\[^\\]+\\)/m;

// The TOML Assay writes: [table] lines, key = "string" | number | true/false | ["one-line", "array"], # comments.
function parseToml(text, file) {
  const out = {};
  let table = out;
  for (const [i, raw] of text.split(/\r?\n/u).entries()) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const at = `${file}:${i + 1}`;
    const head = /^\[([A-Za-z0-9_.-]+)\]$/u.exec(line);
    if (head) {
      table = out[head[1]] ??= {};
      continue;
    }
    const kv = /^([A-Za-z0-9_-]+)\s*=\s*(.+)$/u.exec(line);
    if (!kv) {
      bad(at, "not a key = value line");
      continue;
    }
    const value = valueOf(kv[2].replace(/\s+#[^"\]]*$/u, ""));
    if (value === undefined) bad(at, `${kv[1]}: a string, a number, true, false or a one-line list of strings`);
    else if (kv[1] in table) bad(at, `${kv[1]} given twice`);
    else table[kv[1]] = value;
  }
  return out;
}

function valueOf(text) {
  const t = text.trim();
  if (t === "true" || t === "false") return t === "true";
  if (/^-?\d+(\.\d+)?$/u.test(t)) return Number(t);
  if (/^"(?:[^"\\]|\\.)*"$/u.test(t)) return JSON.parse(t);
  if (/^'[^']*'$/u.test(t)) return t.slice(1, -1);
  if (t.startsWith("[") && t.endsWith("]")) {
    const inner = t.slice(1, -1).trim();
    if (!inner) return [];
    const items = inner.match(/"(?:[^"\\]|\\.)*"|'[^']*'/gu) ?? [];
    const rest = inner.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/gu, "").replace(/[\s,]/gu, "");
    if (rest) return undefined;
    return items.map((x) => (x.startsWith('"') ? JSON.parse(x) : x.slice(1, -1)));
  }
  return undefined;
}

const isList = (v) => Array.isArray(v) && v.every((x) => typeof x === "string");

function checkLanguages() {
  const file = "languages.json";
  const doc = JSON.parse(readFileSync(path.join(root, file), "utf8"));
  if (typeof doc.schema !== "string") bad(file, "schema missing");
  if (!isList(doc.features) || !doc.features.length) bad(file, "features: a list of feature names");
  if (!Array.isArray(doc.languages)) {
    bad(file, "languages: a list");
    return { ids: new Set(), features: [] };
  }
  // An extension two languages share (.hcl, .proto, .xlf) is decided by Assay in the order it reads them; a new
  // language that claims a taken extension is refused by Assay before it is sent.
  const ids = new Set();
  for (const [i, l] of doc.languages.entries()) {
    const at = `${file} › ${l?.id ?? `#${i + 1}`}`;
    if (!ID.test(`${l.id ?? ""}`)) bad(at, "id: lower case letters, digits, . + # and dashes");
    else if (ids.has(l.id)) bad(at, "id given twice");
    ids.add(l.id);
    if (typeof l.name !== "string" || !l.name.trim()) bad(at, "name missing");
    for (const key of ["ext", "names", "markers"]) if (!isList(l[key])) bad(at, `${key}: a list of strings`);
    if (isList(l.ext)) {
      for (const e of l.ext) if (!/^\.[\w.+-]{1,20}$/u.test(e)) bad(at, `ext ${e}: starts with a dot`);
      if (new Set(l.ext).size < l.ext.length) bad(at, "an extension given twice");
    }
    if (isList(l.ext) && isList(l.names) && !l.ext.length && !l.names.length)
      bad(at, "an extension or a file name");
    if (!LAYERS.includes(l.layer)) bad(at, `layer: one of ${LAYERS.join(", ")}`);
    if (!KINDS.includes(l.kind)) bad(at, `kind: one of ${KINDS.join(", ")}`);
    if (!Number.isInteger(l.ink)) bad(at, "ink: a whole number");
    if (l.group !== null && (typeof l.group !== "string" || !l.group))
      bad(at, "group: a language id, or null");
  }
  const sorted = doc.languages.map((l) => l.id);
  const want = [...sorted].sort((a, b) => a.localeCompare(b));
  if (sorted.join() !== want.join()) bad(file, "languages are kept sorted by id");
  return { ids, features: doc.features ?? [] };
}

const filesIn = (dir) => (existsSync(path.join(root, dir)) ? readdirSync(path.join(root, dir)) : []);

function checkChecks(known) {
  const ids = new Set();
  for (const name of filesIn("checks")) {
    if (name === "README.md") continue;
    const file = `checks/${name}`;
    if (!name.endsWith(".toml")) {
      bad(file, "checks/ holds <id>.toml files only");
      continue;
    }
    const text = readFileSync(path.join(root, file), "utf8");
    const m = parseToml(text, file);
    const id = name.slice(0, -5);
    ids.add(id);
    for (const key of Object.keys(m)) {
      if (!(key in MANIFEST)) bad(file, `${key}: not a manifest field`);
      else if (MANIFEST[key] === "list" ? !isList(m[key]) : typeof m[key] !== "string")
        bad(file, `${key}: ${MANIFEST[key] === "list" ? "a list of strings" : "a string"}`);
    }
    for (const key of REQUIRED) if (m[key] == null || m[key] === "") bad(file, `${key} is required`);
    if (!CHECK_ID.test(id)) bad(file, "the file name is the id: lower case letters, digits and dashes");
    if (m.id !== undefined && m.id !== id) bad(file, `id ${m.id} is not the file name`);
    if (m.scope && !SCOPES.includes(m.scope)) bad(file, `scope: one of ${SCOPES.join(", ")}`);
    if (m.parser && !PARSERS.includes(m.parser)) bad(file, `parser: one of ${PARSERS.join(", ")}`);
    if (m.severity && !SEVERITIES.includes(m.severity))
      bad(file, `severity: one of ${SEVERITIES.join(", ")}`);
    for (const s of STAGES) if (m[s] && !MODES.includes(m[s])) bad(file, `${s}: one of ${MODES.join(", ")}`);
    if (isList(m.languages))
      for (const l of m.languages) if (!known.ids.has(l)) bad(file, `language ${l} is not in languages.json`);
    if (isList(m.features))
      for (const f of m.features) if (!known.features.includes(f)) bad(file, `feature ${f} unknown`);
    if (ABSOLUTE.test(text)) bad(file, "holds a path of somebody's machine");
  }
  for (const id of filesIn("presets")) {
    if (id === "README.md") continue;
    const dir = `presets/${id}`;
    if (!statSync(path.join(root, dir)).isDirectory()) bad(dir, "presets/ holds one folder per check");
    else if (!ids.has(id)) bad(dir, `no checks/${id}.toml`);
    else
      for (const f of filesIn(dir))
        if (ABSOLUTE.test(readFileSync(path.join(root, dir, f), "utf8")))
          bad(`${dir}/${f}`, "holds a path of somebody's machine");
  }
}

function checkAdapters() {
  for (const name of filesIn("data/adapters")) {
    if (name === "README.md") continue;
    const file = `data/adapters/${name}`;
    if (!name.endsWith(".toml")) {
      bad(file, "data/adapters/ holds <id>.toml files only");
      continue;
    }
    const text = readFileSync(path.join(root, file), "utf8");
    const doc = parseToml(text, file);
    const a = doc.adapter;
    if (!a || Object.keys(doc).length !== 1) {
      bad(file, "one [adapter] table");
      continue;
    }
    for (const key of Object.keys(a)) if (!ADAPTER.includes(key)) bad(file, `${key}: not an adapter field`);
    if (a.id !== name.slice(0, -5)) bad(file, `id ${a.id} is not the file name`);
    if (!CHECK_ID.test(`${a.id ?? ""}`)) bad(file, "id: lower case letters, digits and dashes");
    for (const key of ["language", "library", "store"])
      if (typeof a[key] !== "string" || !a[key].trim()) bad(file, `${key} missing`);
    for (const key of ["write", "read"]) if (a[key] !== undefined && !isList(a[key])) bad(file, `${key}: a list`);
    if (!a.write?.length && !a.read?.length) bad(file, "write or read: at least one call");
    for (const c of [...(a.write ?? []), ...(a.read ?? [])])
      if (!/\(/u.test(c) || !/\{model\}|\{fields\}/u.test(c))
        bad(file, `${c}: a call such as db.{model}.insert({fields})`);
    if (a.naming && !NAMINGS.includes(a.naming)) bad(file, `naming: one of ${NAMINGS.join(", ")}`);
    if (ABSOLUTE.test(text)) bad(file, "holds a path of somebody's machine");
  }
}

const jsonFiles = (prefix = "") =>
  readdirSync(path.join(root, prefix), { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".") || entry.name === "node_modules") return [];
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return jsonFiles(rel);
    return entry.name.endsWith(".json") && !rel.startsWith("presets/") ? [rel] : [];
  });

function checkFormat() {
  for (const file of jsonFiles()) {
    const text = readFileSync(path.join(root, file), "utf8");
    try {
      if (text !== json(JSON.parse(text))) bad(file, "not formatted (run npm run format)");
    } catch (error) {
      bad(file, `not JSON (${error.message})`);
    }
  }
}

if (process.argv[2] === "format") {
  for (const file of jsonFiles()) {
    const text = readFileSync(path.join(root, file), "utf8");
    const out = json(JSON.parse(text));
    if (text !== out) {
      writeFileSync(path.join(root, file), out);
      console.log(`knowledge: formatted ${file}`);
    }
  }
} else {
  checkFormat();
  if (!problems.length) {
    const known = checkLanguages();
    checkChecks(known);
    checkAdapters();
  }
  for (const p of problems) console.error(`knowledge: ${p}`);
  if (problems.length) process.exit(1);
  console.log("knowledge: consistent");
}
