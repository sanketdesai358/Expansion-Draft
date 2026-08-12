import assert from "node:assert/strict";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    {
      ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
    },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the scenario selection page first", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Build the NBA&#x27;s Next Team/);
  assert.match(html, /How do you want to build the pool/);
  assert.match(html, /START WITH DEFAULT PROTECTIONS/);
  assert.match(html, /OPEN PROTECTION BOARD/);
  assert.doesNotMatch(html, /Twenty-one manually set teams/);
  assert.doesNotMatch(html, /HISTORICAL MODE/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});
