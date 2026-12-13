// Run after the same art preparation and type checks as the normal game.
// Classic scripts make these builds usable from a local folder (file://).
import { build } from "vite";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const outDir = resolve("dist/offline");
await build({
  base: "./",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir,
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false,
    lib: {
      entry: "src/main.tsx", name: "Numberdroid", formats: ["iife"],
      fileName: () => "game.js", cssFileName: "game",
    },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const template = await readFile("index.html", "utf8");
const entry = '<script type="module" src="/src/main.tsx"></script>';
if (!template.includes(entry)) throw new Error("Check the game entry point before packaging.");
for (const [filename, defaults] of [["Prolog.html", "prologue=1"], ["Raumtest.html", "floor=studio-room"], ["Numberdroid.html", ""]]) {
  const page = template.replace(entry, `<link rel="stylesheet" href="./game.css" />
    <script src="./game.js" data-preview="${defaults}"></script>`);
  await writeFile(resolve(outDir, filename), page);
}
