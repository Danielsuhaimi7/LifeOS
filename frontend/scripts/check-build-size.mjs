import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const dist = new URL("../dist/", import.meta.url);
const manifest = JSON.parse(readFileSync(new URL(".vite/manifest.json", dist), "utf8"));
const visited = new Set();
const assets = new Set();

function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) throw new Error(`Missing manifest entry: ${key}`);
  if (chunk.file.endsWith(".js")) assets.add(chunk.file);
  for (const dependency of chunk.imports ?? []) visit(dependency);
}

visit("index.html");
let compressed = 0;
for (const asset of assets) compressed += gzipSync(readFileSync(new URL(asset, dist))).length;
const budget = 225 * 1024;
console.log(`Initial JavaScript: ${(compressed / 1024).toFixed(1)} KiB gzip / 225 KiB budget (${assets.size} files)`);
if (compressed > budget) process.exitCode = 1;
