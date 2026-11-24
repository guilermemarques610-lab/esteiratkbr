// Envia o produto para a loja usando o endereço e a chave salvos no popup.
async function sendToStore(payload) {
  const { storeUrl, cloneKey } = await chrome.storage.local.get(["storeUrl", "cloneKey"]);
  if (!storeUrl || !cloneKey) return { ok: false, error: "Configure o endereço da loja e a chave no ícone da extensão." };
  if (/tiktok|vt\.tiktok/i.test(storeUrl)) return { ok: false, error: "O campo 'Endereço da loja' deve ter o link da SUA loja (ex.: https://sualoja.lovable.app), não o link do TikTok." };
  try {
    const res = await fetch(`${storeUrl.replace(/\/+$/, "")}/api/public/clone-import`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-clone-key": cloneKey },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) return { ok: false, error: data.error || (res.ok ? "Esse endereço não é da sua loja. Use o link da loja publicada." : `Erro ${res.status}`) };
    return { ok: true, data };
  } catch (e) {
    return { ok: false, error: "Não consegui falar com a loja. Confira o endereço." };
  }
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === "CLONE_PRODUCT") {
    sendToStore(request.payload).then(sendResponse);
    return true;
  }
});
