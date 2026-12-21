import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tokens = readFileSync(new URL("../src/design-system/tokens.css", import.meta.url), "utf8");
const components = readFileSync(new URL("../src/design-system/components.css", import.meta.url), "utf8");
const sheets = readFileSync(new URL("../src/finance/financeViews.css", import.meta.url), "utf8");

test("mobile system supplies shared touch and safe-area sheet styles", () => {
  assert.match(tokens, /--mobile-touch-target:\s*44px/);
  assert.match(tokens, /--mobile-gutter:/);
  assert.match(components, /min-height:\s*var\(--mobile-touch-target\)/);
  assert.match(sheets, /quick-add-dialog\s*\{[^}]*env\(safe-area-inset-bottom\)/);
  assert.match(sheets, /prefers-reduced-motion:\s*no-preference/);
});
