export async function shareStoreLink(title: string, channel = "share") {
  const url = window.location.href;
  if (channel === "WhatsApp" || channel === "Facebook" || channel === "Telegram") {
    const target = channel === "WhatsApp"
      ? `https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`
      : channel === "Facebook"
        ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
        : `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
    window.open(target, "_blank", "noopener,noreferrer");
    return "Compartilhamento aberto";
  }
  if (channel !== "Copiar Link" && navigator.share) {
    try { await navigator.share({ title, url }); return ""; }
    catch (error) { if (error instanceof Error && error.name === "AbortError") return ""; }
  }
  try {
    await navigator.clipboard.writeText(url);
    return "Link copiado";
  } catch {
    return "Não foi possível copiar. Copie o endereço na barra do navegador.";
  }
}