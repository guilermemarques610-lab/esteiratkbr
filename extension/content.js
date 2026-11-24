(function () {
  if (document.getElementById("clonador-btn")) return;
  const btn = document.createElement("button");
  btn.id = "clonador-btn";
  btn.textContent = "⚡ Clonar para a loja";
  Object.assign(btn.style, { position: "fixed", bottom: "24px", right: "20px", zIndex: "2147483647", padding: "13px 22px",
    background: "#fe2c55", color: "#fff", fontWeight: "700", fontSize: "14px", border: "2px solid #fff", borderRadius: "30px",
    boxShadow: "0 8px 24px rgba(254,44,85,.5)", cursor: "pointer" });
  const reset = (t, c) => setTimeout(() => { btn.textContent = "⚡ Clonar para a loja"; btn.style.background = "#fe2c55"; btn.disabled = false; }, t);
  btn.onclick = async () => {
    btn.disabled = true;
    btn.textContent = "⏳ Clonando...";
    const payload = await clonadorExtractComplete();
    chrome.runtime.sendMessage({ action: "CLONE_PRODUCT", payload }, (resp) => {
      if (resp && resp.ok) {
        btn.textContent = "✓ Clonado!";
        btn.style.background = "#00b37e";
        if (confirm(`Produto clonado na loja!\n${payload.reviews?.length || 0} avaliações capturadas.\n${payload.reviewCapture?.warning || ''}\nAbrir a página do produto?`)) window.open(resp.data.url, "_blank");
        reset(2500);
      } else {
        btn.textContent = "Erro ao clonar";
        btn.style.background = "#f59e0b";
        alert((resp && resp.error) || "Erro ao enviar para a loja.");
        reset(2500);
      }
    });
  };
  document.body.appendChild(btn);
})();
