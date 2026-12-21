import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { billToday } from "../src/finance/billSchedule.ts";

test("transaction ledger exposes each transaction as an accessible detail button", async () => {
  const server = await createServer({
    configFile: false, root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true }, appType: "custom", esbuild: { jsx: "automatic" },
  });
  try {
    const { TransactionLedger } = await server.ssrLoadModule("/src/finance/TransactionLedger.tsx");
    const markup = renderToStaticMarkup(createElement(TransactionLedger, {
      entries: [{ id: "one", kind: "expense", amountSen: 2450, date: billToday(), category: "Groceries", account: "Bank", memo: "Weekly shop", linked: false }],
      onAdd: () => {}, onOpen: () => {},
    }));
    assert.match(markup, /<button[^>]*class="ledger-row ledger-row-open"[^>]*aria-label="Open transaction Weekly shop"/);
    assert.match(markup, /Groceries/);
  } finally { await server.close(); }
});
