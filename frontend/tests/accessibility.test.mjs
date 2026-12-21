import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tokens = readFileSync(new URL("../src/design-system/tokens.css", import.meta.url), "utf8");
const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

function luminance(hex) {
  const channels = hex.match(/[a-f\d]{2}/gi).map((value) => {
    const n = parseInt(value, 16) / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

for (const theme of ["light", "dark"]) {
  test(`${theme} text tokens meet normal-text contrast on primary surfaces`, () => {
    const block = theme === "light" ? tokens.split(':root[data-theme="dark"]')[0] : tokens.split(':root[data-theme="dark"]')[1];
    const colors = Object.fromEntries([...block.matchAll(/--color-([\w-]+):\s*(#[\da-f]{6})/gi)].map((match) => [match[1], match[2]]));
    for (const foreground of ["text", "text-muted", "text-subtle"]) {
      for (const background of ["background", "surface"]) {
        assert.ok(contrast(colors[foreground], colors[background]) >= 4.5, `${foreground} on ${background}`);
      }
    }
    assert.ok(contrast(colors["accent-contrast"], colors.accent) >= 4.5);
  });
}

test("keyboard focus and reduced-motion styles are present", () => {
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /prefers-reduced-motion:\s*reduce/);
});
