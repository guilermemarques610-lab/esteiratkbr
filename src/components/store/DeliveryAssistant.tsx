import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { MessageCircle, Send, X, RotateCcw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { askDeliveryAssistant } from "@/lib/delivery-assistant.functions";

type Msg = { role: "user" | "assistant"; content: string };
const QUICK = ["Quando chega meu pedido?", "Onde está meu pacote agora?", "Precisa ter alguém em casa?"];

export function DeliveryAssistant({ orderId, token, context }: { orderId: string; token: string; context: string }) {
  const ask = useServerFn(askDeliveryAssistant);
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      content: "Oi! Sou o assistente de entrega. Pode perguntar qualquer coisa sobre o seu pedido.",
    },
  ]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [refund, setRefund] = useState<"idle" | "confirm" | "done">("idle");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy, refund]);

  const send = async (q: string) => {
    const question = q.trim().slice(0, 1000);
    if (!question || busy) return;
    const next = [...msgs, { role: "user" as const, content: question }];
    setMsgs(next);
    setText("");
    setBusy(true);
    try {
      const r = await ask({ data: { orderId, token, context, history: next.slice(1).slice(-8) } });
      setMsgs((m) => [...m, { role: "assistant", content: r.answer ?? r.error ?? "Não consegui responder agora." }]);
    } catch {
      setMsgs((m) => [
        ...m,
        { role: "assistant", content: "Não consegui responder agora. Tente de novo em instantes." },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Dúvidas sobre a entrega"
          className="fixed bottom-5 right-5 z-40 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg"
        >
          <span className="absolute inset-0 animate-ping rounded-full bg-primary opacity-40" aria-hidden="true" />
          <MessageCircle className="relative size-7" />
        </button>
      )}
      {open && (
        <div
          role="dialog"
          aria-label="Assistente de entrega"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80vh] flex-col rounded-t-2xl border border-border bg-background shadow-2xl sm:inset-x-auto sm:bottom-5 sm:right-5 sm:w-96 sm:rounded-2xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="font-bold">Assistente de entrega</p>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Fechar">
              <X className="size-5" />
            </Button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {msgs.map((m, i) => (
              <p
                key={i}
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
              >
                {m.content}
              </p>
            ))}
            {busy && (
              <p role="status" className="w-fit rounded-2xl bg-muted px-3 py-2 text-muted-foreground">
                digitando…
              </p>
            )}
            {msgs.length === 1 && (
              <div className="flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void send(q)}
                    className="rounded-full border border-border px-3 py-1.5 text-xs"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}
            {refund === "confirm" && (
              <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3">
                <p className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="size-4 text-destructive" />
                  Confirmar pedido de reembolso?
                </p>
                <p className="mt-2">
                  Deseja prosseguir com o pedido de reembolso? O cancelamento e a devolução do valor dependem da análise
                  do atendimento e da confirmação do pagamento.
                </p>
                <div className="mt-3 flex gap-2">
                  <Button size="sm" variant="destructive" onClick={() => setRefund("done")}>
                    Sim, quero o reembolso
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setRefund("idle")}>
                    Voltar
                  </Button>
                </div>
              </div>
            )}
            {refund === "done" && (
              <p className="rounded-xl bg-muted p-3">
                Você confirmou sua solicitação de reembolso, e o pedido foi registrado com sucesso! Nossa equipe de
                atendimento ficará responsável pelo processamento do seu reembolso, que será realizado em até 30 dias.
                Agradecemos pela compreensão!
              </p>
            )}
            <div ref={end} />
          </div>
          <form
            className="flex gap-2 border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send(text);
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={1000}
              placeholder="Escreva sua dúvida…"
              aria-label="Sua dúvida"
              className="min-w-0 flex-1 rounded-full border border-input bg-background px-4 py-2 text-sm"
            />
            <Button type="submit" size="icon" disabled={busy || !text.trim()} aria-label="Enviar">
              <Send className="size-4" />
            </Button>
          </form>
          {refund === "idle" && (
            <Button
              type="button"
              variant="link"
              onClick={() => setRefund("confirm")}
              className="h-auto gap-1.5 px-0 pt-0 pb-3 text-xs font-bold text-foreground underline [&_svg]:size-3"
            >
              <RotateCcw />
              Pedir reembolso
            </Button>
          )}
        </div>
      )}
    </>
  );
}
