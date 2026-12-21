import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

test("quick add and note editor expose accessible names", async () => {
  const server = await createServer({
    configFile: false,
    root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true },
    appType: "custom",
    esbuild: { jsx: "automatic" },
  });
  try {
    const { QuickAddDialog, QuickNoteEditor } = await server.ssrLoadModule("/src/components/QuickAddDialog.tsx");
    const trigger = renderToStaticMarkup(createElement(QuickAddDialog, { render: () => null }));
    assert.match(trigger, /aria-label="Add new item"/);
    assert.match(trigger, /aria-haspopup="dialog"/);
    const editor = renderToStaticMarkup(createElement(QuickNoteEditor, {
      onSave: async () => {}, onCancel: () => {}, saving: false,
    }));
    assert.match(editor, /<label[^>]*><span>Title<\/span><input/);
    assert.match(editor, /<label[^>]*><span>Content<\/span><textarea/);
    assert.match(editor, /type="submit"/);
  } finally {
    await server.close();
  }
});
