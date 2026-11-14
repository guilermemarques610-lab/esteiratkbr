import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPaymentReceiptLink } from "@/lib/payment-receipt.functions";

export function PaymentReceiptLink({ orderId }: { orderId: string }) {
  const lookup = useServerFn(getPaymentReceiptLink);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function open() {
    if (busy) return;
    setBusy(true); setMessage("");
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await lookup({ data: { orderId } });
      if (url) { if (tab) tab.location.href = url; else window.location.assign(url); }
      else { tab?.close(); setMessage("Não enviado"); }
    } catch { tab?.close(); setMessage("Não foi possível abrir"); }
    finally { setBusy(false); }
  }
  return <div><Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => void open()}><ReceiptText className="h-4 w-4" />{busy ? "Buscando..." : "Ver comprovante"}</Button>{message && <p role="status" className="text-[11px] text-muted-foreground">{message}</p>}</div>;
}