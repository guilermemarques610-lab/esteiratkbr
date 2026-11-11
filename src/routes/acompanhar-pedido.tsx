import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { ArrowRight, LoaderCircle, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StoreLogo } from "@/components/store/StoreLogo";
import { requestTrackingRecovery } from "@/lib/tracking-recovery.functions";

export const Route = createFileRoute("/acompanhar-pedido")({
  head: () => ({ meta: [
    { title: "Acompanhar pedido — Consulta por e-mail" },
    { name: "description", content: "Receba os links privados de acompanhamento das suas compras no e-mail usado no pedido." },
    { property: "og:title", content: "Acompanhar pedido — Consulta por e-mail" },
    { property: "og:description", content: "Consulte o acompanhamento das suas compras com segurança." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] }),
  component: TrackingRecoveryPage,
});
function TrackingRecoveryPage() {
  const request = useServerFn(requestTrackingRecovery);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError("");
    try { const result = await request({ data: { email } }); setMessage(result.message); }
    catch { setError("Não foi possível solicitar o link. Confira seu e-mail e tente novamente."); }
    finally { setPending(false); }
  }
  return <main className="min-h-screen bg-background text-foreground">
    <header className="border-b border-border px-6 py-4"><div className="mx-auto flex max-w-5xl items-center gap-3"><StoreLogo className="h-11 w-11" /><span className="font-display text-lg font-bold">Acompanhar pedido</span></div></header>
    <section className="mx-auto max-w-md px-6 py-16 sm:py-24">
      <div className="mb-6 flex size-14 items-center justify-center rounded-lg bg-brand-soft text-brand"><Mail className="size-7" /></div>
      <h1 className="font-display text-3xl font-bold">Onde está meu pedido?</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Informe o e-mail usado na compra para receber seu link de acompanhamento.</p>
      {message ? <div role="status" className="mt-8 space-y-5"><ShieldCheck className="size-8 text-success" /><h2 className="text-xl font-bold">Confira seu e-mail</h2><p className="text-sm leading-6 text-muted-foreground">{message}</p><Button variant="outline" onClick={() => setMessage("")}>Consultar outro e-mail</Button></div> :
        <form onSubmit={submit} className="mt-8 space-y-5">
          <div className="space-y-2"><label htmlFor="tracking-email" className="text-sm font-semibold">E-mail da compra</label><Input id="tracking-email" type="email" autoComplete="email" required maxLength={254} placeholder="seuemail@exemplo.com" value={email} onChange={event => setEmail(event.target.value)} className="h-12" disabled={pending} /></div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={pending} className="h-12 w-full gap-2">{pending ? <LoaderCircle className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}{pending ? "Solicitando…" : "Receber link de rastreio"}</Button>
        </form>}
      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="size-4 shrink-0" />Acesso privado enviado somente ao e-mail da compra.</p>
    </section>
  </main>;
}