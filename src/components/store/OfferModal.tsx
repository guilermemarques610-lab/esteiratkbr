import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { currency, getUpsellOffer } from "@/data/products";
import { useCart } from "@/lib/cart";
import { logStoreEvent } from "@/lib/analytics";
import { campaignDestination } from "@/lib/vantra-model";

export interface OfferModalSpec {
  offerId: string;
  eventName: string;
  minutes: number;
  /** Chamada principal do pop-up, em destaque. */
  headline: string;
  /** Nome curto do produto, uma linha. */
  productName: string;
  acceptLabel: string;
  declineLabel: string;
}

function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

/** Pop-up de última chance: uma chamada, uma foto, um preço, um botão. */
export function OfferModal(props: { open: boolean; onOpenChange: (open: boolean) => void; spec: OfferModalSpec; onDecline: () => void }) {
  const navigate = useNavigate();
  const { startDirectPurchase, loaded } = useCart();
  const timer = useCountdown(props.spec.minutes * 60);
  const item = getUpsellOffer(props.spec.offerId);

  useEffect(() => {
    if (props.open) void logStoreEvent(`${props.spec.eventName}:aberto`);
  }, [props.open, props.spec.eventName]);

  if (!item) return null;

  const aceitar = () => {
    void logStoreEvent(`${props.spec.eventName}:aceito`);
    startDirectPurchase(item, 1);
    props.onOpenChange(false);
    window.location.assign(campaignDestination("/checkout", `${window.location.search}${window.location.search ? "&" : "?"}origem=oferta`));
  };
  const recusar = () => {
    void logStoreEvent(`${props.spec.eventName}:recusado`);
    props.onOpenChange(false);
    props.onDecline();
  };

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-xs rounded-2xl gap-0 p-0 sm:max-w-xs">
        <div className="bg-brand px-4 py-2 text-center text-[12px] font-bold text-brand-foreground">
          ⏳ Expira em {timer}
        </div>
        <div className="p-5 text-center">
          <DialogTitle className="text-[25px] font-extrabold uppercase leading-[1.4] tracking-normal text-brand">
            {props.spec.headline}
          </DialogTitle>
          <DialogDescription className="sr-only">{props.spec.productName}</DialogDescription>
          <img src={item.image} alt={props.spec.productName} className="mx-auto mt-4 h-auto max-h-[170px] w-auto max-w-full object-contain" />
          <p className="mt-3 text-[13px] font-bold">{props.spec.productName}</p>
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Por apenas</p>
          <p className="text-[40px] font-extrabold leading-none text-brand">{currency(item.price)}</p>
          <p className="mt-2 text-[12px] font-semibold text-success">
            <span className="mr-1.5 inline-block size-2 rounded-full bg-success align-middle" />Frete grátis
          </p>
          <button
            type="button"
            disabled={!loaded}
            onClick={aceitar}
            className="mt-4 w-full rounded-full bg-brand py-4 text-[15px] font-extrabold text-brand-foreground shadow-lg disabled:opacity-60"
          >
            {props.spec.acceptLabel.replace("{preco}", currency(item.price))}
          </button>
          <button type="button" onClick={recusar} className="mt-3 text-[12px] text-muted-foreground underline">
            {props.spec.declineLabel}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
