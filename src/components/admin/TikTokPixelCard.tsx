import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useTrackingSettings } from "@/components/Tracking";
import { isPixelReady, trackClickButton } from "@/lib/tiktok";
import { getTikTokTokenStatus, saveTikTokServerSettings } from "@/lib/tracking.functions";
import { RadioTower } from "lucide-react";

const EVENTS = [
  { name: "Pageview", when: "Sempre que alguém abre qualquer página da loja" },
  { name: "ViewContent", when: "Ao abrir a página do produto" },
  { name: "ClickButton", when: 'Ao clicar em "Comprar agora"' },
  { name: "AddToCart", when: "Ao adicionar o produto ao carrinho" },
  { name: "InitiateCheckout", when: 'Ao clicar em "Finalizar compra" no carrinho' },
  { name: "AddPaymentInfo", when: "Ao confirmar o pedido no Pix" },
  { name: "PlaceAnOrder", when: "Quando o pedido é criado" },
  { name: "CompletePayment", when: "Quando o pagamento é confirmado — enviado pelo servidor" },
];

export function TikTokPixelCard() {
  const queryClient = useQueryClient();
  const settings = useTrackingSettings();
  const tokenStatusFn = useServerFn(getTikTokTokenStatus);
  const saveServerFn = useServerFn(saveTikTokServerSettings);
  const [pixelId, setPixelId] = useState("");
  const [testCode, setTestCode] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [scope, setScope] = useState<"all" | "purchases">("all");
  const [accessToken, setAccessToken] = useState("");
  const [eventsApi, setEventsApi] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const serverSide = useQuery({
    queryKey: ["tracking-settings", "server"],
    queryFn: () => tokenStatusFn({ data: undefined as never }),
  });

  useEffect(() => {
    if (!serverSide.data) return;
    setEventsApi(serverSide.data.eventsApiEnabled);
  }, [serverSide.data]);

  useEffect(() => {
    if (!settings.data) return;
    setPixelId(settings.data.tiktok_pixel_id ?? "");
    setTestCode(settings.data.tiktok_test_event_code ?? "");
    setEnabled(settings.data.tiktok_enabled);
    setScope(settings.data.tiktok_event_scope === "purchases" ? "purchases" : "all");
  }, [settings.data]);

  const save = useMutation({
    mutationFn: async () => {
      const id = pixelId.trim();
      if (id && !/^[A-Za-z0-9]{10,32}$/.test(id)) {
        throw new Error("ID do pixel inválido. Copie o código exato do TikTok Ads (só letras e números).");
      }
      const { error: upsertError } = await supabase.from("tracking_settings").upsert({
        id: "default",
        tiktok_pixel_id: id || null,
        tiktok_test_event_code: testCode.trim() || null,
        tiktok_enabled: enabled,
        tiktok_event_scope: scope,
        updated_at: new Date().toISOString(),
      });
      if (upsertError) throw upsertError;
      await saveServerFn({ data: { accessToken: accessToken.trim() || null, eventsApiEnabled: eventsApi } });
    },
    onSuccess: () => {
      setError(null);
      setAccessToken("");
      setMessage("Pixel salvo. Recarregue a loja para começar a rastrear.");
      void queryClient.invalidateQueries({ queryKey: ["tracking-settings"] });
    },
    onError: (err) => {
      setMessage(null);
      setError(err instanceof Error ? err.message : "Não foi possível salvar o pixel.");
    },
  });


  return (
    <section className="admin-card p-5">
      <div className="flex items-center gap-2"><RadioTower className="size-4 text-brand" /><h2 className="text-base font-bold">Pixel do TikTok Ads</h2></div>
      <p className="mt-1 text-[13px] text-muted-foreground">
        Cole aqui o ID do seu pixel. A loja passa a enviar todos os eventos de venda para o TikTok,
        do primeiro clique até o pagamento.
      </p>

      <form
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          save.mutate();
        }}
      >
        <label className="text-sm font-medium">
          ID do pixel
          <input
            value={pixelId}
            onChange={(e) => setPixelId(e.target.value)}
            maxLength={40}
            placeholder="Ex: CQ1A2B3C4D5E6F7G8H"
            className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
          />
        </label>
        <label className="text-sm font-medium">
          Código de teste (opcional)
          <input
            value={testCode}
            onChange={(e) => setTestCode(e.target.value)}
            maxLength={40}
            placeholder="TEST12345"
            className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
          />
        </label>
        <label className="text-sm font-medium sm:col-span-2">
          Token da API de eventos (envio pelo servidor)
          <input
            value={accessToken}
            onChange={(e) => setAccessToken(e.target.value)}
            type="password"
            placeholder={
              serverSide.data?.hasToken
                ? "Token já salvo — cole um novo só se quiser trocar"
                : "Cole o Access Token do Gerenciador de Eventos"
            }
            className="mt-1 w-full rounded-lg border border-input bg-background/60 px-3 py-2 text-[14px] outline-none focus:border-brand"
          />
          <span className="mt-1 block text-[12px] font-normal text-muted-foreground">
            Com ele, cada pagamento confirmado é enviado direto ao TikTok pelo servidor, sem depender
            do navegador da cliente. Por segurança o token nunca é exibido de volta; escreva
            <strong> remover</strong> para apagá-lo.
          </span>

        </label>
        <fieldset className="sm:col-span-2 rounded-xl border border-border bg-muted/30 p-3">
          <legend className="px-1 text-[13px] font-bold">O que enviar para o TikTok</legend>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-muted/40">
            <input
              type="radio"
              name="tiktok-scope"
              checked={scope === "all"}
              onChange={() => setScope("all")}
              className="mt-0.5 h-4 w-4 accent-brand"
            />
            <span className="text-[13px]">
              <strong className="block text-foreground">Enviar eventos completos</strong>
              <span className="text-muted-foreground">
                Todo o funil: visita, clique, carrinho, checkout, pedido e pagamento. Aquece o pixel
                mais rápido e monta públicos maiores.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 hover:bg-muted/40">
            <input
              type="radio"
              name="tiktok-scope"
              checked={scope === "purchases"}
              onChange={() => setScope("purchases")}
              className="mt-0.5 h-4 w-4 accent-brand"
            />
            <span className="text-[13px]">
              <strong className="block text-foreground">Enviar somente compras pagas</strong>
              <span className="text-muted-foreground">
                Só pedido criado e pagamento confirmado. Otimização 100% focada em conversão de venda.
              </span>
            </span>
          </label>
        </fieldset>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input
            type="checkbox"
            checked={eventsApi}
            onChange={(e) => setEventsApi(e.target.checked)}
            className="h-4 w-4 accent-brand"
          />
          Enviar compras pagas pelo servidor
        </label>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            className="h-4 w-4 accent-brand"
          />
          Rastreamento ativo
        </label>
        {error && <p className="text-[13px] font-medium text-destructive sm:col-span-2">{error}</p>}
        {message && <p className="text-[13px] font-medium text-foreground sm:col-span-2">{message}</p>}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button
            type="submit"
            disabled={save.isPending}
            className="rounded-lg bg-brand px-5 py-2.5 text-[13px] font-bold text-brand-foreground disabled:opacity-60"
          >
            {save.isPending ? "Salvando..." : "Salvar pixel"}
          </button>
          <button
            type="button"
            onClick={() => {
              trackClickButton("Teste do painel");
              setError(null);
              setMessage(
                isPixelReady()
                  ? "Evento de teste enviado. Confira em Gerenciador de eventos › Testar eventos."
                  : "O pixel ainda não carregou nesta página. Salve o ID e recarregue o painel.",
              );
            }}
            className="rounded-lg border border-border px-5 py-2.5 text-[13px] font-semibold"
          >
            Enviar evento de teste
          </button>
        </div>
      </form>

      <div className="mt-4 rounded-xl border border-border bg-muted/40 p-3">
        <p className="text-[13px] font-bold">Eventos enviados automaticamente</p>
        <ul className="mt-2 space-y-1 text-[12px] text-muted-foreground">
          {EVENTS.map((event) => (
            <li key={event.name}>
              <strong className="text-foreground">{event.name}</strong> — {event.when}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[12px] text-muted-foreground">
          O identificador de clique do TikTok (ttclid) e os parâmetros de campanha são guardados
          automaticamente, mesmo quando o visitante chega por encurtador, cloaker ou redirecionamento.
        </p>
      </div>
    </section>
  );
}
