import { X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function StoreInfoDialog({ title, onClose }: { title: string; onClose: () => void }) {
  return <div className="fixed inset-0 z-[70] flex items-end justify-center bg-foreground/50" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label={title} className="relative w-full max-w-md rounded-t-lg bg-background p-5" onClick={(event) => event.stopPropagation()}>
      <Button variant="ghost" size="icon" aria-label="Fechar informações" className="absolute right-2 top-2" onClick={onClose}><X /></Button>
      <h2 className="pr-10 text-base font-bold">{title}</h2>
      <p className="mt-4 text-sm text-muted-foreground">{title === "Atendimento" || title === "Denunciar"
        ? "O canal de atendimento desta loja ainda não está disponível."
        : "Seus dados são usados para processar pedidos e entregas, conforme a legislação vigente. A compra é finalizada por Pix. Consulte o resumo do pedido antes de confirmar o pagamento."}</p>
    </section>
  </div>;
}