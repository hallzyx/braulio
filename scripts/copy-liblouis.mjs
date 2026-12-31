// Puts the braille engine and only the tables it needs where the browser can fetch them.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const from = "node_modules/liblouis-build";
const to = "public/liblouis";
mkdirSync(`${to}/tables`, { recursive: true });
copyFileSync(`${from}/build-no-tables-utf16.js`, `${to}/liblouis.js`);

const tables = new Set();
function add(name) {
  if (tables.has(name)) return;
  tables.add(name);
  copyFileSync(`${from}/tables/${name}`, `${to}/tables/${name}`);
  for (const [, child] of readFileSync(`${from}/tables/${name}`, "latin1").matchAll(/^\s*include\s+(\S+)/gm)) add(child);
}
add("es-g1.ctb");
add("en-ueb-g1.ctb");
// The bundled Spanish table gives "!" other dots than "¡". The Spanish Braille Commission (ONCE, B 2) uses 2-3-5 for both.
const chardefs = `${to}/tables/es-chardefs.cti`;
const fixed = readFileSync(chardefs, "latin1").replace(/^(punctuation \\x0021\s+)256\b/m, "$1235");
if (!/^punctuation \\x0021\s+235\b/m.test(fixed)) throw new Error("Spanish exclamation mark was not fixed");
writeFileSync(chardefs, fixed, "latin1");
writeFileSync(`${to}/tables.json`, JSON.stringify([...tables]));
