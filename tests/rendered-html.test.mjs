import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  return readFile(new URL("../.next/server/app/index.html", import.meta.url), "utf8");
}

test("server-renders the scenario selection page first", async () => {
  const html = await render();
  assert.match(html, /<title>Build the NBA&#x27;s Next Team/);
  assert.match(html, /How do you want to build the pool/);
  assert.match(html, /START WITH DEFAULT PROTECTIONS/);
  assert.match(html, /OPEN PROTECTION BOARD/);
  assert.match(html, /How the expansion draft works/);
  assert.match(html, /Teams protect eight/);
  assert.match(html, /Draft at least 14/);
  assert.doesNotMatch(html, /Twenty-one manually set teams/);
  assert.doesNotMatch(html, /HISTORICAL MODE/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});
