import { it } from "node:test";
import assert from "node:assert/strict";
import { notifyPushcut } from "./pushcut.server";

it("bounds notification delivery on the synchronous Pix path", async () => {
  const originalFetch = globalThis.fetch;
  const originalUrl = process.env['PUSHCUT_GENERATED_URL'];
  process.env['PUSHCUT_GENERATED_URL'] = 'https://notification.invalid/local-test';
  let elapsed = 0;
  globalThis.fetch = async (_input, init) => {
    const started = Date.now();
    await new Promise<void>((resolve) => init?.signal?.addEventListener('abort', () => { elapsed = Date.now() - started; resolve(); }, { once: true }));
    throw new Error('local simulated timeout');
  };
  try {
    const keepAlive = setInterval(() => {}, 1000);
    try { await notifyPushcut('gerado', { amount: 79.9 }, 500); } finally { clearInterval(keepAlive); }
    assert.ok(elapsed >= 450 && elapsed < 1500, `elapsed ${elapsed} ms`);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalUrl === undefined) delete process.env['PUSHCUT_GENERATED_URL'];
    else process.env['PUSHCUT_GENERATED_URL'] = originalUrl;
  }
});