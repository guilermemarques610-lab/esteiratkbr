import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Plus, Save, ShieldOff } from "lucide-react";
import { addShipmentEvent, revokeTrackingAccess, saveShipment } from "@/lib/order-tracking.functions";
import { shipmentLabels, shipmentStatuses } from "@/lib/order-tracking";

export function ShipmentEditor({ orderId }: { orderId: string }) {
  const qc = useQueryClient();
  const read = useQuery({ queryKey: ["admin", "shipment", orderId], queryFn: async () => {
    const { data, error } = await supabase.from("pix_orders").select("tracking_code,tracking_url,tracking_carrier,tracking_estimated_at,payment_verified_at").eq("id", orderId).single();
    if (error) throw error;
    return data;
  } });
  if (read.error) return <p role="alert">Não foi possível carregar o envio.</p>;
  if (!read.data) return <p role="status">Carregando envio…</p>;
  return <Editor key={`${orderId}-${read.data.tracking_code}-${read.data.tracking_carrier}`} orderId={orderId} initial={read.data} onSave={() => void qc.invalidateQueries({ queryKey: ["admin", "shipment", orderId] })} />;
}

function Editor({ orderId, initial, onSave }: { orderId: string; initial: { tracking_code: string | null; tracking_url: string | null; tracking_carrier: string | null; tracking_estimated_at: string | null; payment_verified_at: string | null }; onSave: () => void }) {
  const save = useServerFn(saveShipment);
  const add = useServerFn(addShipmentEvent);
  const revoke = useServerFn(revokeTrackingAccess);
  const [message, setMessage] = useState("");
  const [shipment, setShipment] = useState({ carrier: initial.tracking_carrier ?? "", code: initial.tracking_code ?? "", url: initial.tracking_url ?? "", estimatedAt: initial.tracking_estimated_at ?? "" });
  const [event, setEvent] = useState({ status: "preparacao" as typeof shipmentStatuses[number], description: "", occurredAt: "", city: "", region: "", proofUrl: "" });
  const history = useQuery({ queryKey: ["admin", "shipment-events", orderId], queryFn: async () => {
    const { data, error } = await supabase.from("order_tracking_events").select("id,status,description,occurred_at,city,region").eq("order_id", orderId).order("occurred_at", { ascending: false });
    if (error) throw error;
    return data;
  } });
  const qc = useQueryClient();
  const saving = useMutation({ mutationFn: () => save({ data: { orderId, ...shipment } }), onSuccess: () => { setMessage("Informações de envio salvas."); onSave(); }, onError: (e: Error) => setMessage(e.message) });
  const adding = useMutation({ mutationFn: () => add({ data: { orderId, ...event, occurredAt: new Date(event.occurredAt).toISOString() } }), onSuccess: () => {
    setMessage("Movimentação real registrada."); setEvent(p => ({ ...p, description: "", occurredAt: "", proofUrl: "" })); void qc.invalidateQueries({ queryKey: ["admin", "shipment-events", orderId] });
  }, onError: (e: Error) => setMessage(e.message) });
  const revoking = useMutation({ mutationFn: () => revoke({ data: { orderId } }), onSuccess: () => setMessage("Acesso privado revogado."), onError: (e: Error) => setMessage(e.message) });
  const cls = "mt-1 min-h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-sm";
  return <div className="mt-4 border-t border-border pt-4">
    {message && <p role="status" className="mb-3 text-sm">{message}</p>}
    <form onSubmit={e => { e.preventDefault(); saving.mutate(); }} className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs">Transportadora<input className={cls} value={shipment.carrier} onChange={e => setShipment(p => ({ ...p, carrier: e.target.value }))} maxLength={120} /></label>
      <label className="text-xs">Código de rastreamento<input className={cls} value={shipment.code} onChange={e => setShipment(p => ({ ...p, code: e.target.value }))} maxLength={120} /></label>
      <label className="text-xs">Link oficial da transportadora<input type="url" className={cls} value={shipment.url} onChange={e => setShipment(p => ({ ...p, url: e.target.value }))} /></label>
      <label className="text-xs">Previsão informada pela transportadora<input type="date" className={cls} value={shipment.estimatedAt} onChange={e => setShipment(p => ({ ...p, estimatedAt: e.target.value }))} /></label>
      <Button type="submit" disabled={saving.isPending} variant="outline" className="min-h-11"><Save />Salvar envio</Button>
    </form>
    <h3 className="mb-3 mt-6 text-sm font-semibold">Registrar movimentação real</h3>
    {!initial.payment_verified_at && <p className="mb-3 text-xs text-muted-foreground">Disponível após confirmação do pagamento pela plataforma.</p>}
    <form onSubmit={e => { e.preventDefault(); adding.mutate(); }} className="grid gap-3 sm:grid-cols-2">
      <label className="text-xs">Status<select className={cls} value={event.status} onChange={e => setEvent(p => ({ ...p, status: e.target.value as typeof event.status }))}>{shipmentStatuses.map(status => <option key={status} value={status}>{shipmentLabels[status]}</option>)}</select></label>
      <label className="text-xs">Data e hora da movimentação<input type="datetime-local" className={cls} required value={event.occurredAt} onChange={e => setEvent(p => ({ ...p, occurredAt: e.target.value }))} /></label>
      <label className="text-xs sm:col-span-2">Descrição<textarea className={cls} required maxLength={1000} value={event.description} onChange={e => setEvent(p => ({ ...p, description: e.target.value }))} /></label>
      <label className="text-xs">Cidade<input className={cls} maxLength={120} value={event.city} onChange={e => setEvent(p => ({ ...p, city: e.target.value }))} /></label>
      <label className="text-xs">Estado / região<input className={cls} maxLength={120} value={event.region} onChange={e => setEvent(p => ({ ...p, region: e.target.value }))} /></label>
      <label className="text-xs sm:col-span-2">Link da foto ou comprovante (opcional)<input type="url" className={cls} value={event.proofUrl} onChange={e => setEvent(p => ({ ...p, proofUrl: e.target.value }))} /></label>
      <Button type="submit" className="min-h-11" disabled={adding.isPending || !initial.payment_verified_at}><Plus />Registrar atualização</Button>
    </form>
    <ul className="my-4 space-y-3">{(history.data ?? []).map(item => <li key={item.id} className="border-l-2 border-border pl-3 text-xs"><strong>{shipmentLabels[item.status]}</strong><p className="mt-1">{item.description}</p><p className="mt-1 text-muted-foreground">{new Date(item.occurred_at).toLocaleString("pt-BR")} · {[item.city, item.region].filter(Boolean).join(" / ")}</p></li>)}</ul>
    <Button variant="ghost" className="text-destructive" disabled={revoking.isPending} onClick={() => { if (window.confirm("Revogar o link privado deste pedido? O cliente perderá o acesso por esse link.")) revoking.mutate(); }}><ShieldOff />Revogar link privado</Button>
  </div>;
}