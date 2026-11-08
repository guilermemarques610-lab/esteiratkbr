import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Zap } from "lucide-react";
import { getPaymentSettings, selectPaymentProvider } from "@/lib/payment-settings.functions";
import { selectableProviders as paymentProviders, providerNames, type PaymentProvider } from "@/lib/payment-providers";

export function GatewaySwitcher() {
  const qc = useQueryClient();
  const read = useServerFn(getPaymentSettings);
  const select = useServerFn(selectPaymentProvider);
  const { data, isLoading } = useQuery({
    queryKey: ["gateway-switcher"],
    staleTime: 10_000,
    queryFn: async () => {
      const rows = await Promise.all(paymentProviders.map((p) => read({ data: { provider: p } })));
      return {
        active: rows[0]?.activeProvider as PaymentProvider | null,
        ready: Object.fromEntries(paymentProviders.map((p, i) => [p, Boolean(rows[i]?.configured && rows[i]?.hasSecret)])) as Record<PaymentProvider, boolean>,
      };
    },
  });
  const change = useMutation({
    mutationFn: (provider: PaymentProvider) => select({ data: { provider, enabled: true } }),
    onSuccess: (_r, provider) => {
      toast.success(`${providerNames[provider]} agora é o gateway principal.`);
      qc.invalidateQueries();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="mt-4 rounded-lg border border-border bg-background p-3">
      <div className="mb-2 flex items-center gap-2 text-[12px] font-bold">
        <Zap className="h-4 w-4 text-brand" /> Gateway principal
        <span className="font-normal text-muted-foreground">— troca na hora para os próximos Pix</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {paymentProviders.map((p) => {
          const active = data?.active === p;
          const ready = data?.ready[p];
          return (
            <button
              key={p}
              type="button"
              disabled={isLoading || change.isPending || active || !ready}
              onClick={() => { if (confirm(`Trocar o gateway principal para ${providerNames[p]}?`)) change.mutate(p); }}
              title={!ready ? "Salve as chaves em Pagamentos/API antes de ativar" : undefined}
              className={`inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-[12px] font-bold transition-colors disabled:cursor-not-allowed ${active ? "border-brand bg-brand text-primary-foreground" : "border-border hover:bg-muted disabled:opacity-50"}`}
            >
              {active && <CheckCircle2 className="h-4 w-4" />}
              {providerNames[p]}
              {!ready && !isLoading && <span className="font-normal">(sem chaves)</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
