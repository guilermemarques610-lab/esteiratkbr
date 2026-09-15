import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUp,
  BadgeCheck,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Plus,
  Search,
  Share2,
  Shield,
  ShoppingCart,
  Star,
  Store,
  Ticket,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { currency, product, type StoreProduct } from "@/data/products";
import { useCart } from "@/lib/cart";

const TABS = ["Visão geral", "Vídeos dos criadores", "Opiniões", "Descrição", "Recomendações"];

function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3.5 w-3.5 ${i < Math.round(value) ? "fill-star text-star" : "text-muted-foreground/40"}`}
        />
      ))}
    </span>
  );
}

export function ProductPage() {
  const [slide, setSlide] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [protectionOpen, setProtectionOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [showTop, setShowTop] = useState(false);
  const { items, count, subtotal, addItem, removeItem, setQuantity } = useCart();
  const navigate = useNavigate();
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const scrollTo = (tab: string) => {
    setActiveTab(tab);
    sectionRefs.current[tab]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const buyNow = () => {
    addItem(
      {
        id: product.id,
        title: product.title,
        image: product.images[0] ?? "",
        price: product.price,
        originalPrice: product.originalPrice,
      },
      1,
    );
    navigate({ to: "/checkout" });
  };

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto max-w-md bg-background pb-24 shadow-sm">
        {/* Header */}
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-2">
          <button aria-label="Voltar" className="p-1">
            <ChevronRight className="h-5 w-5 rotate-180" />
          </button>
          <button className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-full bg-muted px-3 text-left">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs text-muted-foreground">{product.title}</span>
          </button>
          <button aria-label="Compartilhar" className="p-1" onClick={() => setShareOpen(true)}>
            <Share2 className="h-5 w-5" />
          </button>
          <button
            aria-label="Carrinho"
            className="relative p-1"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
                {count}
              </span>
            )}
          </button>
          <button aria-label="Mais opções" className="p-1">
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </header>

        {/* Gallery */}
        <div className="relative bg-muted/40">
          <div className="grid aspect-square place-items-center overflow-hidden">
            <img
              src={product.images[slide]}
              alt={product.title}
              className="h-full w-full object-contain"
              width={1024}
              height={1024}
            />
          </div>
          <span className="absolute bottom-3 right-3 rounded-full bg-foreground/70 px-2 py-0.5 text-[11px] text-background">
            {slide + 1}/{product.images.length}
          </span>
          <div className="flex justify-center gap-1.5 pb-2">
            {product.images.map((_, i) => (
              <button
                key={i}
                aria-label={`Imagem ${i + 1}`}
                onClick={() => setSlide(i)}
                className={`h-1.5 rounded-full transition-all ${i === slide ? "w-4 bg-foreground" : "w-1.5 bg-foreground/30"}`}
              />
            ))}
          </div>
        </div>

        {/* Price banner */}
        <section className="bg-deal px-4 py-3 text-deal-foreground">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-deal-foreground px-1.5 py-0.5 text-sm font-extrabold text-deal">
                  -{product.discountPercent}.00%
                </span>
                <span className="text-3xl font-extrabold tracking-tight">
                  {currency(product.price)}
                </span>
                <span className="grid h-7 w-7 place-items-center rounded-full border-2 border-deal-foreground">
                  <Check className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-1 text-lg text-deal-muted line-through">
                {currency(product.originalPrice)}
              </p>
            </div>
            <button
              className="flex flex-col items-end gap-1 text-right"
              onClick={() => setProtectionOpen(true)}
            >
              <span className="flex items-center gap-1 text-xl font-bold">
                <BadgeCheck className="h-6 w-6" /> Oficial
              </span>
              <span className="text-xs text-deal-muted">
                100% autêntico · Devoluções gratuitas ›
              </span>
            </button>
          </div>
        </section>

        {/* Coupons strip */}
        <div className="flex gap-2 overflow-x-auto px-3 py-2">
          <span className="flex shrink-0 items-center gap-1 rounded bg-brand-soft px-2 py-1 text-sm font-medium text-brand-soft-foreground">
            <Ticket className="h-4 w-4" />
            {product.couponText}
          </span>
          <span className="flex shrink-0 items-center rounded bg-brand-soft px-2 py-1 text-sm font-medium text-brand-soft-foreground">
            {product.bonusText} ›
          </span>
        </div>

        {/* Title */}
        <section className="border-b border-border px-4 pb-3">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-sm font-semibold leading-snug">{product.title}</h1>
            <button aria-label="Salvar" className="shrink-0 p-1">
              <Bookmark className="h-5 w-5" />
            </button>
          </div>
          <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 fill-star text-star" />
            {product.rating.toFixed(1)} ({product.ratingCount}) · {product.soldCount} vendidos
          </p>
        </section>

        {/* Shipping */}
        <section className="border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-xs">
            <Truck className="h-4 w-4 shrink-0" />
            <span className="rounded bg-brand-soft px-1.5 py-0.5 font-semibold text-brand-soft-foreground">
              Frete grátis
            </span>
            <span>Receba até {product.deliveryDate}</span>
          </div>
          <p className="ml-6 mt-0.5 text-[11px] text-muted-foreground">
            Taxa de envio: {currency(product.shippingFee)}
          </p>
          <button
            className="mt-3 flex w-full items-center gap-2 text-left text-xs"
            onClick={() => setProtectionOpen(true)}
          >
            <Shield className="h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1 truncate">
              Devoluções gratuitas em 30 dias • Cancelamento fácil
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </section>

        {/* Proteção do cliente */}
        <section className="border-b border-border px-4 py-3">
          <button
            className="flex w-full items-center gap-2 text-left"
            onClick={() => setProtectionOpen(true)}
          >
            <span className="grid h-4 w-4 grid-cols-2 gap-0.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <span key={i} className="rounded-[2px] bg-foreground/70" />
              ))}
            </span>
            <span className="text-sm font-semibold">Proteção do cliente</span>
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </button>
          <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
            <li>✓ Devolução gratuita</li>
            <li>✓ Reembolso se algo der errado</li>
            <li>✓ Pagamento 100% seguro</li>
            <li>✓ Se o seu pedido não for enviado no prazo</li>
          </ul>
        </section>

        {/* Ofertas */}
        <section
          className="border-b border-border px-4 py-3"
          ref={(el) => {
            sectionRefs.current["Visão geral"] = el;
          }}
        >
          <h2 className="text-sm font-semibold">Ofertas</h2>
          <div className="mt-2 space-y-2">
            {product.offers.map((offer) => (
              <div
                key={offer.title}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div>
                  <p className="text-sm font-medium">{offer.title}</p>
                  <p className="text-xs text-muted-foreground">{offer.description}</p>
                </div>
                <button className="rounded-full border border-brand px-3 py-1 text-xs font-semibold text-brand">
                  Usar
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Tabs */}
        <nav className="sticky top-[53px] z-20 flex gap-4 overflow-x-auto border-b border-border bg-background px-4 py-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => scrollTo(tab)}
              className={`shrink-0 whitespace-nowrap pb-1 text-sm ${
                activeTab === tab
                  ? "border-b-2 border-brand font-semibold text-brand"
                  : "text-muted-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        {/* Vídeos dos criadores */}
        <section
          className="border-b border-border px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Vídeos dos criadores"] = el;
          }}
        >
          <h2 className="text-sm font-semibold">Vídeos dos criadores</h2>
          <p className="text-xs text-muted-foreground">Conteúdo enviado por quem testou</p>
          <div className="mt-3 flex gap-4 overflow-x-auto pb-1">
            {product.creatorVideos.map((c, i) => (
              <div key={`${c.name}-${i}`} className="flex w-16 shrink-0 flex-col items-center gap-1">
                <span
                  className="grid h-14 w-14 place-items-center rounded-full text-lg font-bold text-white"
                  style={{ backgroundColor: c.avatarColor }}
                >
                  {c.name[0]}
                </span>
                <span className="w-full truncate text-center text-[11px]">{c.name}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Opiniões */}
        <section
          className="border-b border-border px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Opiniões"] = el;
          }}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Avaliações dos clientes ({product.reviewsTotal})
            </h2>
            <span className="text-sm font-semibold text-brand">4.7/5</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
            <Stars value={5} />
            <span>Resumo e classificação dos clientes</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Inclui imagens ou vídeos ({product.reviewsWithMedia})
          </p>
          <div className="mt-2 space-y-1">
            {product.reviewsBreakdown.map((row) => (
              <div key={row.stars} className="flex items-center gap-2 text-xs">
                <span className="w-3">{row.stars}</span>
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-star"
                    style={{ width: row.stars === 5 ? "93%" : "7%" }}
                  />
                </div>
                <span className="text-muted-foreground">({row.count})</span>
              </div>
            ))}
          </div>

          {/* Store card */}
          <div className="mt-4 rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">
              Avaliações da loja (13,9 mil) · Devoluções gratuitas · Frete grátis
            </p>
            <div className="mt-3 flex items-center gap-3">
              <span
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-lg font-bold text-white"
                style={{ backgroundColor: product.store.avatarColor }}
              >
                {product.store.name[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1 truncate text-sm font-semibold">
                  {product.store.name}
                  <BadgeCheck className="h-4 w-4 shrink-0 text-brand" />
                </p>
                <p className="text-xs text-muted-foreground">
                  {product.store.soldCount} vendido(s)
                </p>
              </div>
              <button className="shrink-0 rounded-full bg-foreground px-4 py-1.5 text-xs font-semibold text-background">
                Visitar
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              <strong className="text-foreground">{product.store.responseRate}</strong> responde em
              24h · <strong className="text-foreground">{product.store.onTimeRate}</strong> envios
              pontuais
            </p>
          </div>
        </section>

        {/* Mais desta loja */}
        <section className="border-b border-border px-4 py-4">
          <h2 className="text-sm font-semibold">Mais desta loja</h2>
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {product.moreFromStore.map((item) => (
              <div key={item.id} className="w-28 shrink-0">
                <img
                  src={item.image}
                  alt={item.title}
                  loading="lazy"
                  width={1024}
                  height={1024}
                  className="aspect-square w-full rounded-lg object-cover"
                />
                <p className="mt-1 text-xs font-semibold">{currency(item.price)}</p>
                <span className="rounded bg-brand-soft px-1 text-[10px] font-semibold text-brand-soft-foreground">
                  {item.tag}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Descrição */}
        <section
          className="border-b border-border px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Descrição"] = el;
          }}
        >
          <h2 className="text-sm font-semibold">Descrição</h2>
          <div
            className={`mt-2 space-y-2 text-xs leading-relaxed text-muted-foreground ${descExpanded ? "" : "line-clamp-6"}`}
          >
            {product.description.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <button
            className="mt-2 flex items-center gap-1 text-xs font-semibold text-brand"
            onClick={() => setDescExpanded((v) => !v)}
          >
            {descExpanded ? "Ver menos" : "Ver mais"}
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${descExpanded ? "rotate-180" : ""}`} />
          </button>

          {[
            { id: "specs", label: "Especificações Técnicas" },
            { id: "differentials", label: "Diferenciais" },
            { id: "warranty", label: "Garantia" },
          ].map((sec) => (
            <div key={sec.id} className="mt-2 border-t border-border">
              <button
                className="flex w-full items-center justify-between py-3 text-sm font-semibold"
                onClick={() => setOpenSection(openSection === sec.id ? null : sec.id)}
              >
                {sec.label}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSection === sec.id ? "rotate-180" : ""}`}
                />
              </button>
              {openSection === sec.id && (
                <div className="pb-3 text-xs text-muted-foreground">
                  {sec.id === "specs" && (
                    <dl className="space-y-1">
                      {product.specs.map((s) => (
                        <div key={s.label} className="flex justify-between gap-4">
                          <dt>{s.label}</dt>
                          <dd className="text-foreground">{s.value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  {sec.id === "differentials" && (
                    <ul className="list-disc space-y-1 pl-4">
                      {product.differentials.map((d) => (
                        <li key={d}>{d}</li>
                      ))}
                    </ul>
                  )}
                  {sec.id === "warranty" && (
                    <ul className="list-disc space-y-1 pl-4">
                      {product.warranty.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>

        {/* Recomendações */}
        <section
          className="px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Recomendações"] = el;
          }}
        >
          <h2 className="text-sm font-semibold">Você também pode gostar</h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {product.recommendations.map((item) => (
              <RecommendationCard key={item.id} item={item} />
            ))}
          </div>
        </section>

        {/* Sticky bottom bar */}
        <footer className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center gap-2 border-t border-border bg-background px-3 py-2">
          <button className="flex flex-col items-center gap-0.5 px-1 text-[10px]">
            <Store className="h-5 w-5" />
            Loja
          </button>
          <button className="flex flex-col items-center gap-0.5 px-1 text-[10px]">
            <MessageCircle className="h-5 w-5" />
            Chat
          </button>
          <button
            className="h-11 min-w-0 flex-1 rounded-full bg-muted text-sm font-semibold"
            onClick={() => {
              addItem({
                id: product.id,
                title: product.title,
                image: product.images[0] ?? "",
                price: product.price,
                originalPrice: product.originalPrice,
              });
              setCartOpen(true);
            }}
          >
            Adicionar ao carrinho
          </button>
          <button
            className="h-11 min-w-0 flex-1 rounded-full bg-brand text-sm font-semibold text-brand-foreground"
            onClick={buyNow}
          >
            Comprar agora
            <span className="block text-[10px] font-normal opacity-90">Sem juros</span>
          </button>
        </footer>

        {/* Back to top */}
        {showTop && (
          <button
            aria-label="Voltar ao topo"
            className="fixed bottom-20 right-4 z-30 grid h-10 w-10 place-items-center rounded-full border border-border bg-background shadow-md"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Fechar carrinho"
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setCartOpen(false)}
          />
          <div className="absolute bottom-0 left-1/2 max-h-[80vh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-2xl bg-background p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Carrinho ({count})</h2>
              <button aria-label="Fechar" onClick={() => setCartOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {items.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                Seu carrinho está vazio
              </p>
            ) : (
              <>
                <ul className="mt-3 space-y-3">
                  {items.map((item) => (
                    <li key={item.id} className="flex gap-3">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="h-20 w-20 shrink-0 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs">{item.title}</p>
                        <p className="mt-1 text-sm font-bold text-brand">
                          {currency(item.price)}{" "}
                          <span className="text-xs font-normal text-muted-foreground line-through">
                            {currency(item.originalPrice)}
                          </span>
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          <button
                            aria-label="Diminuir"
                            className="grid h-6 w-6 place-items-center rounded-full border border-border"
                            onClick={() => setQuantity(item.id, item.quantity - 1)}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-sm">{item.quantity}</span>
                          <button
                            aria-label="Aumentar"
                            className="grid h-6 w-6 place-items-center rounded-full border border-border"
                            onClick={() => setQuantity(item.id, item.quantity + 1)}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            aria-label="Remover"
                            className="ml-auto p-1 text-muted-foreground"
                            onClick={() => removeItem(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="text-sm">Subtotal</span>
                  <span className="text-base font-bold">{currency(subtotal)}</span>
                </div>
                <Link
                  to="/checkout"
                  className="mt-3 block rounded-full bg-brand py-3 text-center text-sm font-bold text-brand-foreground"
                  onClick={() => setCartOpen(false)}
                >
                  Finalizar compra
                </Link>
              </>
            )}
          </div>
        </div>
      )}

      {/* Protection modal */}
      {protectionOpen && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Fechar"
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setProtectionOpen(false)}
          />
          <div className="absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 rounded-t-2xl bg-background p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Loja Oficial</h2>
              <button aria-label="Fechar" onClick={() => setProtectionOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Produtos com o selo Oficial vêm diretamente dos proprietários das marcas ou de
              revendedores autorizados, oferecendo benefícios como autenticidade, frete grátis e
              devoluções gratuitas.
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-2">
                <BadgeCheck className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>100% autêntico</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Produtos fornecidos diretamente por proprietários de marcas ou revendedores
                    autorizados.
                  </span>
                </span>
              </li>
              <li className="flex gap-2">
                <Shield className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>Devolução gratuita em 30 dias</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Devoluções gratuitas no período de 30 dias após receber seu produto.
                  </span>
                </span>
              </li>
              <li className="flex gap-2">
                <Truck className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>Frete grátis</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Garantido para produtos elegíveis com um gasto mínimo.
                  </span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* Share modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Fechar"
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setShareOpen(false)}
          />
          <div className="absolute bottom-0 left-1/2 w-full max-w-md -translate-x-1/2 rounded-t-2xl bg-background p-5">
            <h2 className="text-base font-bold">Compartilhar</h2>
            <div className="mt-4 flex gap-4">
              {["Copiar Link", "WhatsApp", "Instagram", "Facebook", "Telegram"].map((label) => (
                <button key={label} className="flex w-14 flex-col items-center gap-1 text-[10px]">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-muted">
                    {label === "Copiar Link" ? (
                      <Copy className="h-5 w-5" />
                    ) : (
                      <Share2 className="h-5 w-5" />
                    )}
                  </span>
                  {label}
                </button>
              ))}
            </div>
            <button
              className="mt-4 w-full rounded-full border border-border py-2.5 text-sm font-semibold"
              onClick={() => setShareOpen(false)}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function RecommendationCard({ item }: { item: StoreProduct }) {
  const { addItem } = useCart();
  return (
    <article className="overflow-hidden rounded-lg border border-border">
      <img
        src={item.image}
        alt={item.title}
        loading="lazy"
        width={1024}
        height={1024}
        className="aspect-square w-full object-cover"
      />
      <div className="p-2">
        <div className="flex gap-1">
          <span className="rounded bg-brand-soft px-1 text-[10px] font-semibold text-brand-soft-foreground">
            Oficial
          </span>
          <span className="rounded bg-muted px-1 text-[10px]">{item.tag}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-xs">{item.title}</p>
        <p className="mt-1 text-[10px] text-muted-foreground">Frete grátis</p>
        <p className="text-[10px] text-muted-foreground">{item.soldLabel}</p>
        <div className="mt-1 flex items-end justify-between">
          <div>
            <p className="text-sm font-bold text-brand">{currency(item.price)}</p>
            <p className="text-[10px] text-muted-foreground line-through">
              {currency(item.originalPrice)}
            </p>
          </div>
          <button
            aria-label="Adicionar ao carrinho"
            className="grid h-8 w-8 place-items-center rounded-full bg-brand text-brand-foreground"
            onClick={() =>
              addItem({
                id: item.id,
                title: item.title,
                image: item.image,
                price: item.price,
                originalPrice: item.originalPrice,
              })
            }
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}
