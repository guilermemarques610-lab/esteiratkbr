import { it } from "node:test";
import assert from "node:assert/strict";
import { copyTextToClipboard } from "./clipboard";

function fakeDoc(copied: string[], execOk = true) {
  return {
    body: { appendChild: () => undefined, removeChild: () => undefined },
    createElement: () => {
      const node = {
        value: "",
        setAttribute: () => undefined,
        style: {} as Record<string, string>,
        select: () => copied.push(node.value),
      };
      return node;
    },
    execCommand: () => {
      return execOk;
    },
  };
}

it("copies the exact text through the async clipboard API", async () => {
  const written: string[] = [];
  const previous = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { writeText: async (text: string) => { written.push(text); } } },
    configurable: true,
  });
  try {
    const ok = await copyTextToClipboard("00020126580123BR.GOV.BCB.PIX", fakeDoc([]));
    assert.equal(ok, true);
    assert.deepEqual(written, ["00020126580123BR.GOV.BCB.PIX"]);
  } finally {
    if (previous) Object.defineProperty(globalThis, "navigator", previous);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

it("falls back to textarea copy when the async clipboard is blocked", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", {
    value: { clipboard: { writeText: async () => { throw new Error("NotAllowedError"); } } },
    configurable: true,
  });
  const copied: string[] = [];
  try {
    const ok = await copyTextToClipboard("52040000000000", fakeDoc(copied));
    assert.equal(ok, true);
    assert.deepEqual(copied, ["52040000000000"]);
  } finally {
    if (previous) Object.defineProperty(globalThis, "navigator", previous);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});

it("reports failure when no copy method works", async () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "navigator");
  Object.defineProperty(globalThis, "navigator", { value: {}, configurable: true });
  try {
    assert.equal(await copyTextToClipboard("abc", fakeDoc([], false)), false);
    assert.equal(await copyTextToClipboard("", fakeDoc([])), false);
  } finally {
    if (previous) Object.defineProperty(globalThis, "navigator", previous);
    else delete (globalThis as { navigator?: unknown }).navigator;
  }
});
