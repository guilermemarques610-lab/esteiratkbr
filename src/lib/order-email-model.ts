export interface OrderEmailModel {
  id: string; name: string; enabled: boolean; is_default: boolean; product_id: string | null;
  delay_hours: number; subject: string; body: string; title: string; highlight: string;
  button_text: string; button_url: string; accent_color: string; signature: string;
  alt_link_text: string; sender_name: string; reply_to: string | null;
}

export function ownTestRecipient(accountEmail: string | null | undefined, recipient: string) {
  const own = accountEmail?.trim().toLowerCase() || "";
  const requested = recipient.trim().toLowerCase();
  if (!own || requested !== own) throw new Error("O teste só pode ser enviado para o e-mail da sua conta conectada.");
  return own;
}

export function selectOrderEmailModel(models: OrderEmailModel[], ids: string[]) {
  const active = models.filter(model => model.enabled && model.delay_hours === 0 && (!model.product_id || ids.includes(model.product_id)));
  return active.find(model => model.product_id && ids.includes(model.product_id)) ?? active.find(model => model.is_default) ?? active[0] ?? null;
}

export function fillOrderEmail(value: string, fields: Record<string, string>) {
  return (value || "").replace(/\{\{(nome|pedido|valor|itens|rastreio|link_rastreio)\}\}/g, (match, key: string) => fields[key] ?? match);
}

export function orderEmailProps(model: OrderEmailModel, fields: Record<string, string>, test = false) {
  return {
    subject: `${test ? "[TESTE] " : ""}${fillOrderEmail(model.subject, fields)}`,
    title: fillOrderEmail(model.title, fields), highlight: fillOrderEmail(model.highlight, fields),
    body: fillOrderEmail(model.body, fields), trackingCode: fields["rastreio"] || "",
    buttonText: fillOrderEmail(model.button_text, fields),
    // A saved generic/external URL must never replace this customer's private link.
    trackingUrl: fields["link_rastreio"] || "", signature: fillOrderEmail(model.signature, fields),
    altLinkText: fillOrderEmail(model.alt_link_text, fields), senderName: model.sender_name || "Lar Achadinhos",
    accent: /^#[a-f0-9]{6}$/i.test(model.accent_color) ? model.accent_color : "#f26522", test,
  };
}