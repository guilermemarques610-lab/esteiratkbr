const $ = (id) => document.getElementById(id);
const say = (text, ok) => { $("msg").textContent = text; $("msg").className = ok ? "ok" : "err"; };

async function extractFromTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/tiktok(shop)?\.com/.test(tab.url || "")) throw new Error("Abra uma página de produto do TikTok Shop.");
  const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["extract.js"] })
    .then(() => chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => clonadorExtractComplete() }));
  if (!res?.result) throw new Error("Não consegui ler a página.");
  return res.result;
}

document.addEventListener("DOMContentLoaded", async () => {
  const { storeUrl = "", cloneKey = "" } = await chrome.storage.local.get(["storeUrl", "cloneKey"]);
  $("url").value = storeUrl; $("key").value = cloneKey;

  $("save").onclick = async () => {
    const url = $("url").value.trim().replace(/\/+$/, "");
    const key = $("key").value.trim();
    if (!/^https:\/\//.test(url)) return say("O endereço precisa começar com https://", false);
    await chrome.storage.local.set({ storeUrl: url, cloneKey: key });
    try {
      const r = await fetch(`${url}/api/public/clone-import`, { headers: { "x-clone-key": key } });
      say(r.ok ? "✓ Conectado à loja!" : "Chave inválida ou loja não encontrada.", r.ok);
    } catch { say("Não consegui falar com a loja.", false); }
  };

  $("run").onclick = async () => {
    say("Clonando...", true);
    try {
      const payload = await extractFromTab();
      chrome.runtime.sendMessage({ action: "CLONE_PRODUCT", payload }, (resp) => {
        if (resp?.ok) { say(`✓ Clonado! ${payload.reviews?.length || 0} avaliações capturadas.${payload.reviewCapture?.warning ? ` ${payload.reviewCapture.warning}` : ''}`, true); chrome.tabs.create({ url: resp.data.url }); }
        else say(resp?.error || "Erro ao enviar.", false);
      });
    } catch (e) { say(e.message, false); }
  };

  $("copy").onclick = async () => {
    try {
      const payload = await extractFromTab();
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
      say("✓ Copiado! Cole em Painel → Importar do TikTok.", true);
    } catch (e) { say(e.message, false); }
  };
});
