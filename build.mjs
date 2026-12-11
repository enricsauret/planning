// Prepara la carpeta dist/ que publica Vercel.
// Uso: node build.mjs        → producción (minificado)
//      node build.mjs --dev  → sin minificar, para depurar en local
import { build } from "esbuild";
import { rm, mkdir, cp, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import JavaScriptObfuscator from "javascript-obfuscator";

const DEV = process.argv.includes("--dev");
const OUT = "dist";
await rm(OUT, { recursive: true, force: true });
await mkdir(`${OUT}/fonts`, { recursive: true });

for (const f of ["manifest.webmanifest", "icons"]) await cp(f, `${OUT}/${f}`, { recursive: true });

// Tipografía servida desde la propia web
const FONTS = ["400", "600", "700", "800"].map((w) => `plus-jakarta-sans-latin-${w}-normal.woff2`);
for (const file of FONTS) await cp(`node_modules/@fontsource/plus-jakarta-sans/files/${file}`, `${OUT}/fonts/${file}`);

const res = await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  format: "iife",
  minify: !DEV,
  sourcemap: false,
  target: ["es2020"],
  legalComments: "none",
  logLevel: "warning",
  write: false,
  jsx: "automatic",
  jsxImportSource: "preact",
  define: { "process.env.NODE_ENV": DEV ? '"development"' : '"production"' },
  outfile: `${OUT}/app.js`,
});
const app = res.outputFiles[0].contents;
const css = await readFile("styles.css");
const VERSION = createHash("sha256").update(app).update(css).digest("hex").slice(0, 10);

// Ofuscación de nivel medio (como en la app del ascensor): textos cifrados, flujo de control enredado y código señuelo.
// La versión se calcula antes, sobre el código sin ofuscar, para que sea estable.
let appOut = app;
if (!DEV) {
  appOut = JavaScriptObfuscator.obfuscate(Buffer.from(app).toString("utf8"), {
    compact: true,
    target: "browser",
    identifierNamesGenerator: "hexadecimal",
    renameGlobals: false,
    controlFlowFlattening: true,
    controlFlowFlatteningThreshold: 0.5,
    deadCodeInjection: true,
    deadCodeInjectionThreshold: 0.2,
    stringArray: true,
    stringArrayEncoding: ["base64"],
    stringArrayThreshold: 0.75,
    stringArrayRotate: true,
    stringArrayShuffle: true,
    splitStrings: true,
    splitStringsChunkLength: 8,
    transformObjectKeys: false,
    selfDefending: false,
    debugProtection: false,
    unicodeEscapeSequence: false,
  }).getObfuscatedCode();
}
await writeFile(`${OUT}/app.js`, appOut);
await writeFile(`${OUT}/styles.css`, css);
const html = (await readFile("index.html", "utf8")).replaceAll("__VERSION__", VERSION);
await writeFile(`${OUT}/index.html`, html);
const sw = (await readFile("sw.js", "utf8")).replaceAll("__VERSION__", VERSION).replace('"__FONTS__"', FONTS.map((f) => `"/fonts/${f}"`).join(", "));
await writeFile(`${OUT}/sw.js`, sw);
console.log(`dist/ listo (versión ${VERSION})`);
