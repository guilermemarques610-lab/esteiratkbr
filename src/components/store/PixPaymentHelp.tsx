import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ReceiptText, Smartphone, Upload, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { preparePaymentReceipt, finishPaymentReceipt } from "@/lib/payment-receipt.functions";
import { receiptSchema } from "@/lib/payment-receipt";

export function PixPaymentHelp({ orderId, token }: { orderId: string | null; token: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const prepare = useServerFn(preparePaymentReceipt);
  const finish = useServerFn(finishPaymentReceipt);
  async function send() {
    if (!file || busy || sent) return;
    const parsed = receiptSchema.safeParse({ orderId, token, mime: file.type, size: file.size });
    if (!parsed.success) {
      setError("Selecione um arquivo JPG, PNG, WEBP ou PDF de até 30 MB.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await prepare({ data: parsed.data });
      if (!result.received && result.url) {
        const response = await fetch(result.url, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
        if (!response.ok && response.status !== 409)
          throw new Error("Não foi possível enviar o arquivo. Tente novamente.");
        await finish({ data: { orderId: parsed.data.orderId, token: parsed.data.token } });
      }
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Não foi possível enviar. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-4 space-y-4 text-left">
      <section className="rounded-lg bg-pix-help p-4 text-pix-help-foreground">
        <h2 className="flex items-center gap-2 text-[14px] font-bold">
          <Smartphone className="h-4 w-4" />
          Como pagar:
        </h2>
        <ol className="mt-2 list-inside list-decimal space-y-1.5 text-[13px] leading-relaxed">
          <li>Abra o app do seu banco</li>
          <li>Acesse a área Pix</li>
          <li>Escaneie o QR Code ou copie e cole o código Pix</li>
          <li>Confirme o pagamento</li>
        </ol>
      </section>
      <p className="text-[12px] font-semibold leading-relaxed">
        Caso tenha efetuado o pagamento e continua nessa tela, coloque o comprovante de pagamento abaixo
      </p>
      <section className="rounded-lg border border-pix-receipt-border bg-pix-receipt p-4 text-pix-receipt-foreground">
        <h2 className="flex items-center gap-2 text-[14px] font-bold">
          <ReceiptText className="h-4 w-4" />
          Anexe o comprovante do Pix
        </h2>
        <p className="mt-2 text-[12px] leading-relaxed">
          Após pagar, você pode enviar o comprovante de transferência. Aceitamos JPG, PNG, WEBP ou PDF (até 30 MB).
        </p>
        <input
          ref={input}
          id="pix-receipt"
          type="file"
          className="sr-only"
          accept="image/jpeg,image/png,image/webp,application/pdf"
          disabled={busy || sent}
          aria-label="Comprovante de pagamento"
          onChange={(e) => {
            const selected = e.target.files?.[0] ?? null;
            setFile(null);
            setError("");
            if (
              selected &&
              !receiptSchema.safeParse({ orderId, token, mime: selected.type, size: selected.size }).success
            ) {
              setError("Selecione um arquivo JPG, PNG, WEBP ou PDF de até 30 MB.");
              return;
            }
            setFile(selected);
          }}
        />
        {sent ? (
          <p role="status" className="mt-3 flex items-center gap-2 text-[13px] font-bold">
            <Check className="h-4 w-4" />
            Comprovante recebido.
          </p>
        ) : (
          <>
            <div className="mt-3 flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => input.current?.click()}
                className="shrink-0 border-pix-receipt-border bg-background text-pix-receipt-foreground"
              >
                <Upload className="h-4 w-4" />
                Escolher arquivo
              </Button>
              <span className="min-w-0 truncate text-[12px]">{file?.name ?? "Nenhum arquivo selecionado"}</span>
            </div>
            <Button
              type="button"
              disabled={!file || busy || !token || !orderId}
              onClick={() => void send()}
              className="mt-3 w-full bg-pix-receipt-action text-pix-receipt-action-foreground hover:bg-pix-receipt-action/90"
            >
              {busy ? "Enviando..." : "Enviar comprovante"}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="mt-2 text-[12px] text-destructive">
            {error}
          </p>
        )}
      </section>
      <aside className="rounded-lg bg-pix-help p-4 text-[12px] leading-relaxed text-pix-help-foreground">
        <p>
          Aviso: Alguns bancos podem exibir alertas de segurança ao pagar via Pix para novos recebedores. Essa é uma
          medida preventiva e não indica problema na transação.
        </p>
      </aside>
    </div>
  );
}
