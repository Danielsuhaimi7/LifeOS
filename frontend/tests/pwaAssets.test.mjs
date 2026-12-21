import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const publicRoot = new URL("../public/", import.meta.url);
test("manifest references square PNG icons at the declared sizes", async () => {
  const manifest = JSON.parse(await readFile(new URL("manifest.webmanifest", publicRoot), "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const icon of manifest.icons) {
    const png = await readFile(new URL(icon.src.slice(1), publicRoot));
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
  assert.ok(manifest.icons.some((icon) => icon.purpose.includes("maskable")));
});
test("Apple touch icon is 180 pixels and linked from the app entry", async () => {
  const png = await readFile(new URL("icons/apple-touch-icon.png", publicRoot));
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.equal(png.readUInt32BE(16), 180);
  assert.equal(png.readUInt32BE(20), 180);
  assert.match(html, /rel="apple-touch-icon"/);
});
