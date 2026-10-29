// Browser-only helper: copies text with the async clipboard API and falls back
// to a hidden textarea + execCommand("copy") for browsers (older iOS Safari)
// where the async API is unavailable or blocked.
type CopyTextarea = {
  value: string;
  setAttribute: (name: string, value: string) => void;
  style: Record<string, string>;
  select: () => void;
};

type CopyDocument = {
  body: { appendChild: (node: CopyTextarea) => unknown; removeChild: (node: CopyTextarea) => unknown };
  createElement: (tag: "textarea") => CopyTextarea;
  execCommand?: (command: "copy") => boolean;
};

function legacyCopy(text: string, doc: CopyDocument): boolean {
  let area: CopyTextarea | null = null;
  try {
    area = doc.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style["position"] = "fixed";
    area.style["top"] = "-1000px";
    area.style["left"] = "0";
    area.style["opacity"] = "0";
    doc.body.appendChild(area);
    area.select();
    return doc.execCommand ? doc.execCommand("copy") : false;
  } catch {
    return false;
  } finally {
    if (area) {
      try {
        doc.body.removeChild(area);
      } catch {
        /* o textarea já saiu do DOM */
      }
    }
  }
}

export async function copyTextToClipboard(
  text: string,
  doc: CopyDocument = document as unknown as CopyDocument,
): Promise<boolean> {
  if (!text) return false;
  const clipboard = globalThis.navigator?.clipboard;
  if (clipboard?.writeText) {
    try {
      await clipboard.writeText(text);
      return true;
    } catch {
      /* cai no fallback: iOS Safari bloqueia a API sem gesto do usuário */
    }
  }
  return legacyCopy(text, doc);
}
