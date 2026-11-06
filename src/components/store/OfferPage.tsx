import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { currency, getUpsellOffer } from "@/data/products";
import { useCart } from "@/lib/cart";
import { logStoreEvent } from "@/lib/analytics";
import { StoreLogo } from "@/components/store/StoreLogo";
import { OfferModal, type OfferModalSpec } from "@/components/store/OfferModal";
import { campaignDestination } from "@/lib/vantra-model";

export interface OfferPageProps {
  offerId: string;
  eventName: string;
  minutes: number;
  topBar: string;
  badge: string;
  title: React.ReactNode;
  pitch: string;
  productName: string;
  productSubtitle: string;
  benefits: string[];
  tip?: string;
  acceptLabel: string;
  declineLabel: string;
  declineTo: "/" | "/upsell2" | "/downsell" | "/obrigado";
  /** Quando existe, o botão de recusar abre um pop-up de última chance antes de sair. */
  downsell?: OfferModalSpec;
}

function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  return `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}`;
}

export function OfferPage(props: OfferPageProps) {
  const navigate = useNavigate();
  const { startDirectPurchase, loaded } = useCart();
  const timer = useCountdown(props.minutes * 60);
  const item = getUpsellOffer(props.offerId);
  const [showDownsell, setShowDownsell] = useState(false);

  useEffect(() => {
    void logStoreEvent(`${props.eventName}:aberto`);
  }, [props.eventName]);

  if (!item) {
    return (
      <main className="grid min-h-screen place-items-center p-6 text-center">
        <Link to="/" className="font-bold text-brand">Voltar à loja</Link>
      </main>
    );
  }

  const aceitar = () => {
    void logStoreEvent(`${props.eventName}:aceito`);
    startDirectPurchase(item, 1);
    window.location.assign(campaignDestination("/checkout", `${window.location.search}${window.location.search ? "&" : "?"}origem=oferta`));
  };
  const recusar = () => {
    void logStoreEvent(`${props.eventName}:recusado`);
    if (props.downsell) {
      setShowDownsell(true);
      return;
    }
    window.location.assign(campaignDestination(props.declineTo, window.location.search));
  };

  return (
    <div className="min-h-screen bg-page pb-10">
      <div className="bg-brand px-4 py-2.5 text-center text-[13px] font-bold text-brand-foreground">
        {props.topBar} {timer}
      </div>
      <main className="mx-auto w-full max-w-md px-4">
        <div className="flex items-center justify-center gap-2 py-4">
          <StoreLogo className="size-7" />
          <span className="text-sm font-bold">Lar Achadinhos</span>
        </div>
        <section className="rounded-2xl bg-background p-5 text-center shadow-sm">
          <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold uppercase text-brand-soft-foreground">
            {props.badge}
          </span>
          <h1 className="mt-4 text-2xl font-extrabold leading-tight">{props.title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{props.pitch}</p>
          <img src={item.image} alt={item.title} className="mx-auto mt-5 h-auto max-h-[320px] w-auto max-w-full rounded-xl object-contain" />
          <h2 className="mt-4 text-lg font-bold">{props.productName}</h2>
          <p className="text-[12px] text-muted-foreground">{props.productSubtitle}</p>
          <div className="mt-4">
            <p className="text-sm font-semibold text-muted-foreground">Por apenas</p>
            <p className="text-4xl font-extrabold text-brand">{currency(item.price)}</p>
            <p className="mt-1 text-[12px] font-semibold text-success">
              <span className="mr-1.5 inline-block size-2 rounded-full bg-success align-middle" />Frete grátis
            </p>
          </div>
          <ul className="mt-5 space-y-2 text-left text-[13px]">
            {props.benefits.map((t) => (
              <li key={t} className="flex gap-2"><span className="text-brand">✓</span>{t}</li>
            ))}
          </ul>
          {props.tip && <p className="mt-5 rounded-lg bg-page p-3 text-[12px] text-muted-foreground">{props.tip}</p>}
          <button
            type="button"
            disabled={!loaded}
            onClick={aceitar}
            className="mt-6 w-full rounded-full bg-brand py-4 text-base font-extrabold text-brand-foreground shadow-lg disabled:opacity-60"
          >
            {props.acceptLabel.replace("{preco}", currency(item.price))}
          </button>
          <p className="mt-2 text-[11px] text-muted-foreground">Pagamento rápido via Pix · seu endereço já está salvo</p>
          <button type="button" onClick={recusar} className="mt-5 text-[12px] text-muted-foreground underline">
            {props.declineLabel}
          </button>
        </section>
      </main>
      {props.downsell && (
        <OfferModal
          open={showDownsell}
          onOpenChange={setShowDownsell}
          spec={props.downsell}
          onDecline={() => window.location.assign(campaignDestination(props.declineTo, window.location.search))}
        />
      )}
    </div>
  );
}
