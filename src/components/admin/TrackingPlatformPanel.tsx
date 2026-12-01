import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Circle, Mail, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTrackingEmailSettings, selectTrackingEmailProvider } from "@/lib/tracking-settings.functions";
import { trackingEmailProviders, trackingEmailNames, type TrackingEmailProvider } from "@/lib/tracking-email-providers";

export function TrackingPlatformPanel() {
  const getSettings = useServerFn(getTrackingEmailSettings);
  const selectProvider = useServerFn(selectTrackingEmailProvider);
  const qc = useQueryClient();
  const [selected, setSelected] = useState<TrackingEmailProvider | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const settings = useQuery({ queryKey: ["admin", "tracking-email-settings"], queryFn: () => getSettings(), staleTime: 30_000, refetchInterval: 30_000 });
  const active = settings.data?.activeProvider;
  const choice = selected ?? active ?? "trackr";
  const activate = useMutation({
    mutationFn: (provider: TrackingEmailProvider) => selectProvider({ data: { provider } }),
    onSuccess: async (_result, provider) => {
      await qc.invalidateQueries({ queryKey: ["admin", "tracking-email-settings"] });
      setFeedback(`${trackingEmailNames[provider]} selecionada para as próximas compras confirmadas.`);
    },
    onError: (error: Error) => setFeedback(error.message),
  });
  const configured = settings.data?.configured[choice] ?? false;
  return <section className="space-y-5 border-t border-border pt-5" aria-label="Plataformas de rastreio">
    <div>
      <h2 className="text-lg font-bold">Plataforma de rastreio e e-mails</h2>
      <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">Plataforma ativa: <strong className="text-foreground">{settings.isPending ? "Carregando…" : settings.error ? "Indisponível" : active ? trackingEmailNames[active] : "Nenhuma"}</strong></p>
    </div>
    {settings.error && <div role="alert" className="flex flex-wrap items-center gap-3 text-sm text-destructive">Não foi possível carregar as plataformas.<Button variant="outline" size="sm" onClick={() => void settings.refetch()}>Tentar novamente</Button></div>}
    <div role="group" aria-label="Escolher plataforma de rastreio" className="grid gap-3 sm:grid-cols-2">
      {trackingEmailProviders.map(provider => {
        const enabled = active === provider;
        const StatusIcon = enabled ? CheckCircle2 : Circle;
        return <Button key={provider} type="button" variant="outline" aria-pressed={choice === provider}
          disabled={settings.isPending || Boolean(settings.error) || activate.isPending}
          onClick={() => { setSelected(provider); setFeedback(null); }}
          className={`h-auto min-h-20 justify-between gap-3 whitespace-normal px-4 py-4 ${choice === provider ? "border-brand bg-brand/10" : ""}`}>
          <span className="flex min-w-0 items-center gap-2 text-left"><Mail className="size-4 shrink-0 text-brand" />{trackingEmailNames[provider]}</span>
          <span className={`flex shrink-0 items-center gap-1.5 text-xs ${enabled ? "text-success" : "text-muted-foreground"}`}><StatusIcon className="size-4" />{settings.isPending ? "Carregando…" : settings.error ? "Indisponível" : enabled ? "Ativada" : "Desativada"}</span>
        </Button>;
      })}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
      <div><p className="font-semibold">{trackingEmailNames[choice]}</p><p className={`mt-1 text-xs ${configured ? "text-success" : "text-muted-foreground"}`}>{settings.isPending ? "Carregando…" : settings.error ? "Indisponível" : configured ? "Credenciais configuradas" : "Credenciais não configuradas"}</p></div>
      <Button type="button" variant="outline" disabled={settings.isPending || Boolean(settings.error) || activate.isPending || !configured}
        onClick={() => activate.mutate(choice)}><Radio className="size-4 shrink-0" />{activate.isPending ? "Alterando…" : active === choice ? "Manter plataforma ativa" : `Usar ${trackingEmailNames[choice]}`}</Button>
    </div>
    {feedback && <p role="status" className={`border-l-2 p-3 text-sm ${activate.isError ? "border-destructive text-destructive" : "border-success text-success"}`}>{feedback}</p>}
  </section>;
}