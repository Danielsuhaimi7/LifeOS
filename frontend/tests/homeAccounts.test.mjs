import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("home account carousel starts with one account and a hidden balance", async () => {
  const server = await createServer({ configFile: false, root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true }, appType: "custom", esbuild: { jsx: "automatic" } });
  try {
    const { HomeAccountCarousel } = await server.ssrLoadModule("/src/finance/HomeAccountCarousel.tsx");
    const markup = renderToStaticMarkup(createElement(HomeAccountCarousel, {
      accounts: [
        { id: "a", name: "Main bank", type: "bank", openingBalanceSen: 123456, archived: false },
        { id: "b", name: "Cash", type: "cash", openingBalanceSen: 5000, archived: false },
      ], transactions: [],
    }));
    assert.match(markup, /Main bank/);
    assert.doesNotMatch(markup, /<h3>Cash<\/h3>/);
    assert.match(markup, /Show account balance/);
    assert.match(markup, /Next account/);
    assert.doesNotMatch(markup, /1,234\.56/);
  } finally { await server.close(); }
});
