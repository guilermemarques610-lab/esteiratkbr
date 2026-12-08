import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { shareStoreLink } from "@/lib/store-share";
import { useDialogFocus } from "@/lib/dialog-focus";
import { StoreInfoDialog } from "./StoreInfoDialog";
import { BadgeCheck, ChevronLeft, House, LayoutList, LayoutGrid, Search, Share2, ShoppingBag, ShoppingCart, Star, X } from "lucide-react";
import { currency, product as legacyProduct, products, type Product } from "@/data/products";
import { fetchImportedProducts } from "@/lib/imported-catalog";
import { isEditorPreview } from "@/lib/editor-preview";
import { Button } from "@/components/ui/button";
import { StoreLogo } from "./StoreLogo";
import { OfficialTags } from "./OfficialTags";
import { useCart } from "@/lib/cart";
import { useEditorPreviewVersion } from "@/lib/editor-preview";
import ticketImg from "@/assets/ticket.png";
import cartPink from "@/assets/cart-pink.png";
import tagEstrela from "@/assets/tag-loja.png";
import cartinha from "@/assets/cartinha.png";

const PRODUCT_PATH = "/produto";

function useDayCountdown() {
  const [left, setLeft] = useState(24 * 60 * 60 - 1);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(left / 3600))}:${p(Math.floor((left % 3600) / 60))}:${p(left % 60)}`;
}

function PriceTags({ product }: { product: Product }) {
  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {product.discountPercent > 0 && <span className="inline-flex items-center gap-0.5 rounded-sm bg-brand-soft px-1 py-0.5 text-[10px] font-bold text-brand-soft-foreground">
        <img src={ticketImg} alt="" className="h-3 w-auto" /> {product.discountPercent}% OFF
      </span>}
      <span className="rounded-sm bg-teal-border px-1 py-0.5 text-[10px] font-semibold text-teal-fg">Frete grátis</span>
    </div>
  );
}

function Rating({ product }: { product: Product }) {
  if (product.reviewsTotal === 0 && product.soldCount === 0) return null;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
      <Star className="h-3 w-3 fill-star text-star" /> {product.rating} | {product.reviewsTotal} avaliações | {product.soldCount} vendidos
    </p>
  );
}

export function Storefront() {
  useEditorPreviewVersion();
  const product = products[0] ?? legacyProduct;
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const [shareFeedback, setShareFeedback] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const [category, setCategory] = useState("");
  const { cartCount } = useCart();
  const [following, setFollowing] = useState(false);
  const [claimed, setClaimed] = useState<Record<string, boolean>>({});
  const [tab, setTab] = useState(0);
  const [sort, setSort] = useState(0);
  const [list, setList] = useState(true);
  const [popup, setPopup] = useState(false);
  useDialogFocus(popup);
  const countdown = useDayCountdown();
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  useEffect(() => {
    if (isEditorPreview()) return;
    let alive = true;
    void fetchImportedProducts(legacyProduct)
      .then((items) => { if (alive) setDbProducts(items); })
      .catch(() => { /* sem acesso ao banco: mostra só o catálogo fixo */ });
    return () => { alive = false; };
  }, []);
  const allProducts = [...products, ...dbProducts.filter((item) => !products.some((fixed) => fixed.id === item.id))];
  const categories = [...new Set(allProducts.map((item) => item.category ?? "Outros"))];
  const visible = allProducts.filter((item) => item.title.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR")) && (!category || item.category === category));
  if (sort === 3) visible.sort((a, b) => a.price - b.price);
  if (sort === 1) visible.sort((a, b) => b.soldCount - a.soldCount);
  if (sort === 2) visible.reverse();

  useEffect(() => {
    try {
      if (sessionStorage.getItem("store-popup-seen")) return;
      sessionStorage.setItem("store-popup-seen", "1");
    } catch { /* storage bloqueado */ }
    const t = setTimeout(() => setPopup(true), 600);
    return () => clearTimeout(t);
  }, []);

  const share = async () => {
    setShareFeedback(await shareStoreLink(product.store.name));
  };

  const coupons = [
    { id: "envio", title: "Cupom de envio", extra: "x7", line: "em pedidos acima de", value: "R$ 59" },
    { id: "desc", title: "Desconto de R$ 5", extra: "", line: "nos pedidos acima de", value: "R$ 80" },
  ];

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto min-h-screen max-w-md bg-background pb-10">
        {/* Topo escuro com a loja */}
        <div className="store-header-background px-3 pb-3 pt-3">
          <header className="flex items-center justify-between text-brand-foreground">
            <Button variant="ghost" size="icon" aria-label="Voltar aos produtos" onClick={() => { setTab(1); setCategory(""); setQuery(""); }}>
              <ChevronLeft className="h-6 w-6" />
            </Button>
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" aria-label="Pesquisar" onClick={() => { searchRef.current?.focus(); searchRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }}><Search className="h-5 w-5" /></Button>
              <button onClick={share} aria-label="Compartilhar"><Share2 className="h-5 w-5" /></button>
              <Link to="/carrinho" aria-label="Sacola" className="relative">
                <ShoppingBag className="h-5 w-5" />
                <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-background">{cartCount}</span>
              </Link>
            </div>
          </header>

          <div className="store-header-background mt-3 flex items-center justify-between rounded-t-xl px-3 py-1.5 text-[11px] text-store-header-foreground">
            <span className="flex items-center gap-1 font-bold"><BadgeCheck className="h-3.5 w-3.5" /> Oficial</span>
            <span className="opacity-80">Devoluções gratuitas · Frete grátis ›</span>
          </div>

          <div className="rounded-b-xl bg-card p-3 shadow-sm">
            <div className="flex items-center gap-3">
              <StoreLogo />
              <div className="min-w-0 flex-1">
                <p className="truncate text-lg font-bold leading-tight" data-editor-field="store-name" data-editor-label="nome da loja">{product.store.name}</p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                  <img src={tagEstrela} alt="" className="h-[15px] w-auto max-w-[70px]" /> Loja verificada
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <button onClick={() => setFollowing((v) => !v)} className={`rounded-full px-5 py-1.5 text-xs font-bold ${following ? "border border-border bg-muted text-foreground" : "bg-brand text-brand-foreground"}`}>
                  {following ? "Seguindo" : "Seguir"}
                </button>
                <Button variant="outline" size="sm" onClick={() => setInfoOpen(true)} className="rounded-full px-5 py-1.5 text-center text-xs font-bold">Mensagem</Button>
              </div>
            </div>

            <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
              {coupons.map((c) => (
                <div key={c.id} className={`flex min-w-[78%] items-center justify-between gap-2 rounded-lg border p-2.5 ${c.id === "envio" ? "border-teal-border bg-teal-soft" : "border-brand-soft bg-background"}`}>
                  <div>
                    <p className="text-xs font-bold">{c.title} <span className="text-teal-fg">{c.extra}</span></p>
                    <p className="text-[10px] text-muted-foreground">{c.line}</p>
                    <p className="text-xs font-bold">{c.value}</p>
                  </div>
                  <button
                    onClick={() => setClaimed((s) => ({ ...s, [c.id]: true }))}
                    disabled={claimed[c.id]}
                    className={`rounded-md px-3 py-1.5 text-xs font-bold text-background disabled:opacity-60 ${c.id === "envio" ? "bg-teal-strong" : "bg-brand"}`}
                  >
                    {claimed[c.id] ? "Resgatado" : "Resgatar"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {shareFeedback && <p role="status" className="px-3 py-2 text-xs">{shareFeedback}</p>}
        <div className="px-3 pb-3"><input ref={searchRef} aria-label="Pesquisar produtos" placeholder="Buscar produtos" value={query} onChange={(e) => { setQuery(e.target.value); setCategory(""); setTab(1); }} className="h-10 w-full rounded-md border border-border bg-background px-3 text-sm" /></div>
        {/* Abas da loja */}
        <nav className="sticky top-0 z-20 flex border-b border-border bg-background text-sm">
          {["Página inicial", "Produtos", "Categorias"].map((t, i) => (
            <button key={t} onClick={() => { setTab(i); if (i !== 2) setCategory(""); }} className={`flex-1 py-3 font-semibold ${tab === i ? "border-b-2 border-foreground text-foreground" : "text-muted-foreground"}`}>{t}</button>
          ))}
        </nav>

        {tab === 0 && (
          <>
            <section className="px-3 pt-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Principais produtos</h2>
                <button onClick={() => setTab(1)} className="text-xs text-muted-foreground">Ver mais ›</button>
              </div>
              <div className="no-scrollbar mt-3 flex gap-3 overflow-x-auto pb-1">
                {allProducts.map((item) => <Link key={item.id} to={PRODUCT_PATH} search={(prev) => ({ ...prev, id: item.id })} className="w-[70%] shrink-0 overflow-hidden rounded-lg border border-border bg-card">
                  <div className="relative"><img src={item.images[0]} alt={item.title} width={512} height={512} decoding="async" className="aspect-square w-full object-contain" loading={item.id === product.id ? "eager" : "lazy"} fetchPriority={item.id === product.id ? "high" : "auto"} />{item.discountPercent > 0 && <span className="absolute left-2 top-2 rounded-md bg-brand px-2 py-1 text-xs font-bold text-brand-foreground">-{item.discountPercent}%</span>}</div>
                  <div className="p-3"><p className="line-clamp-2 text-sm leading-snug"><OfficialTags />{item.title}</p><PriceTags product={item} /><Rating product={item} /><p className="mt-2 text-xl font-bold text-brand">{currency(item.price)}</p>{item.originalPrice > item.price && <p className="text-xs text-muted-foreground line-through">{currency(item.originalPrice)}</p>}</div>
                </Link>)}
              </div>
            </section>
          </>
        )}

        {tab !== 2 ? (
          <section id="produtos" className="px-3 pt-5">
            <div className="flex items-center gap-4 border-b border-border pb-2 text-sm">
              {["Recomendado", "Mais vendidos", "Lançamentos", "Preço"].map((s, i) => (
                <Button key={s} variant="ghost" size="sm" aria-pressed={sort === i} onClick={() => setSort(i)} className={`h-auto px-0 py-1 ${sort === i ? "font-bold text-foreground" : "text-muted-foreground"}`}>{s}</Button>
              ))}
              <Button variant="ghost" size="icon" onClick={() => setList((v) => !v)} className="ml-auto h-7 w-7 shrink-0" aria-label={list ? "Visualizar em grade" : "Visualizar em lista"}>
                {list ? <LayoutGrid className="h-4 w-4" /> : <LayoutList className="h-4 w-4" />}
              </Button>
            </div>

            {visible.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
            <div className={list ? "divide-y divide-border" : "grid grid-cols-2 gap-2 py-3"}>
              {visible.map((item) => <article key={item.id} className={list ? "flex gap-3 py-3" : "overflow-hidden rounded-lg border border-border bg-card"}>
                <Link to={PRODUCT_PATH} search={(prev) => ({ ...prev, id: item.id })} className={list ? "shrink-0" : "block"}><img src={item.images[0]} alt={item.title} loading="lazy" data-editor-field="product-image" data-editor-product={item.id} data-editor-label="foto do produto" className={list ? "h-28 w-28 rounded-lg object-contain" : "aspect-square w-full object-contain"} /></Link>
                <div className={list ? "min-w-0 flex-1" : "p-2"}>
                  <Link to={PRODUCT_PATH} search={(prev) => ({ ...prev, id: item.id })} className="line-clamp-2 text-sm font-semibold leading-snug" data-editor-field="product-title" data-editor-product={item.id} data-editor-label="título do produto"><OfficialTags />{item.title}</Link>
                  <PriceTags product={item} /><Rating product={item} />
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-2"><div><p className="text-lg font-bold text-brand">{currency(item.price)}</p>{item.originalPrice > item.price && <p className="text-[11px] text-muted-foreground line-through">{currency(item.originalPrice)}</p>}</div>
                    <Button asChild size="sm" className="bg-brand text-brand-foreground"><Link to={PRODUCT_PATH} search={(prev) => ({ ...prev, id: item.id })}><Search className="h-4 w-4" /> Ver produto</Link></Button>
                  </div>
                </div>
              </article>)}
            </div>
          </section>
        ) : (
          <div className="divide-y divide-border px-3">{categories.map((name) => <Button key={name} variant="ghost" className="h-14 w-full justify-between rounded-none" onClick={() => { setCategory(name); setTab(1); }}>{name}<span>{allProducts.filter((item) => item.category === name).length} produtos ›</span></Button>)}<Button variant="ghost" className="w-full" onClick={() => { setCategory(""); setTab(1); }}>Todos os produtos</Button></div>
        )}

        <p className="px-3 pt-6 text-center text-[11px] text-muted-foreground">Pagamento 100% seguro · Devolução gratuita em 30 dias</p>
      </div>

      {popup && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center"
          style={{ background: "rgba(0, 0, 0, 0.45)", backdropFilter: "blur(1.5px)" }}
          onClick={() => setPopup(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Oferta do Lar"
            className="relative flex flex-col items-center"
            style={{ width: "min(92vw, 400px)", padding: "56px 0 26px 0", borderRadius: 22, overflow: "hidden", background: "transparent" }}
            onClick={(e) => e.stopPropagation()}
          >
            <img src={cartinha} alt="Cartinha de Desconto" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "fill", display: "block" }} />
            <span
              className="absolute left-0 flex w-full justify-center"
              style={{
                top: 14,
                fontWeight: 900,
                fontSize: "1.05rem",
                letterSpacing: "0.6px",
                background: "linear-gradient(90deg,#ffd700,#fffbe6)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
                textShadow: "0 2px 8px rgba(0,0,0,0.2)",
                zIndex: 1,
              }}
            >
              OFERTA DO LAR
            </span>
            <div className="pointer-events-none relative flex flex-col items-center" style={{ gap: 12, zIndex: 1 }}>
              <div style={{ marginTop: 18, fontSize: "2.1rem", fontWeight: 900, letterSpacing: "1px", lineHeight: 1.1, color: "#222", textShadow: "0 2px 8px #fff" }}>
                {product.discountPercent}% OFF
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: 8, color: "#fe2d55", textShadow: "0 2px 8px #fff" }}>
                no seu pedido!
              </div>
              <div style={{ fontSize: "0.95rem", marginTop: 10, color: "#333", textShadow: "0 2px 8px #fff", lineHeight: 1.45, maxWidth: "68%", padding: "0 6px", textAlign: "center" }}>
                <span className="block">Encontre seus próximos achadinhos</span>
                <span className="block">para sua casa e seu dia a dia.</span>
                <span className="mt-1.5 block text-[0.93em] opacity-90">Aproveite as ofertas da loja.</span>
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: 600, color: "#fff", background: "#fe2d55cc", borderRadius: 8, padding: "6px 18px", marginTop: 18, boxShadow: "0 2px 8px #0002" }}>
                Termina em {countdown}
              </div>
              <Link
                to="/loja"
                onClick={() => { setPopup(false); setTab(1); }}
                style={{
                  marginTop: 18,
                  background: "#fff",
                  color: "#fe2d55",
                  fontWeight: 900,
                  fontSize: "1.08rem",
                  padding: "10px 34px",
                  borderRadius: 28,
                  boxShadow: "0 2px 10px rgba(0,0,0,0.1)",
                  letterSpacing: "0.4px",
                  pointerEvents: "auto",
                }}
              >
                Resgatar agora
              </Link>
            </div>
            <button
              onClick={() => setPopup(false)}
              aria-label="Fechar"
              style={{ position: "absolute", top: 10, right: 14, background: "none", border: "none", fontSize: 28, color: "#fe2d55", cursor: "pointer", zIndex: 2, pointerEvents: "auto", lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        </div>
      )}
      {infoOpen && <StoreInfoDialog title="Atendimento" onClose={() => setInfoOpen(false)} />}
    </div>
  );
}
