import { useReducer, useState, type CSSProperties, type Dispatch, type ReactNode } from "react";
import { BadgeCheck, ChevronLeft, ImageIcon, Minus, Pencil, Plus, Search, ShieldCheck, ShoppingBag, Star, Trash2, Truck } from "lucide-react";
import { currency } from "@/data/products";
import { demoCartReducer, type StoreContent, type StoreEditorProduct } from "@/lib/store-editor-content";

export type EditorTab = "loja" | "produtos" | "pagina" | "carrinho" | "checkout";
export interface EditorTarget { tab: EditorTab; fieldId: string; productId?: string; label: string }

interface PreviewProps {
  content: StoreContent;
  tab: EditorTab;
  selectedProductId: string;
  editMode: boolean;
  device: "desktop" | "mobile";
  onEdit: (target: EditorTarget) => void;
  onNavigate: (tab: EditorTab, productId?: string) => void;
}

function Editable({ children, target, editMode, onEdit, className = "" }: {
  children: ReactNode; target: EditorTarget; editMode: boolean; onEdit: (target: EditorTarget) => void; className?: string;
}) {
  if (!editMode) return <div className={className}>{children}</div>;
  return (
    <div className={`group/editable relative rounded-md outline outline-1 outline-transparent transition hover:outline-brand/60 ${className}`}>
      {children}
      <button
        type="button"
        aria-label={`Editar ${target.label}`}
        title={`Editar ${target.label}`}
        onClick={(event) => { event.preventDefault(); event.stopPropagation(); onEdit(target); }}
        className="absolute -right-2 -top-2 z-20 grid size-7 place-items-center rounded-full border border-brand/30 bg-background text-brand opacity-100 shadow-md transition lg:opacity-0 lg:group-hover/editable:opacity-100"
      >
        <Pencil className="size-3.5" />
      </button>
    </div>
  );
}

const accentStyle = (color: string) => ({ backgroundColor: color }) as CSSProperties;
const accentText = (color: string) => ({ color }) as CSSProperties;

export function EditorPreview({ content, tab, selectedProductId, editMode, device, onEdit, onNavigate }: PreviewProps) {
  const firstProduct = content.products.find((item) => item.visible) ?? content.products[0];
  const selectedProduct = content.products.find((item) => item.id === selectedProductId) ?? firstProduct;
  const [cart, updateCart] = useReducer(demoCartReducer, firstProduct ? [{ productId: firstProduct.id, quantity: 1 }] : []);
  const [added, setAdded] = useState("");

  if (!selectedProduct) return <p className="p-8 text-center text-sm text-muted-foreground">Adicione um produto para começar.</p>;

  const addProduct = (id: string) => {
    updateCart({ type: "add", productId: id });
    setAdded(content.products.find((item) => item.id === id)?.title ?? "Produto");
  };

  return (
    <div className="catalog-preview min-h-full bg-muted/60 text-foreground">
      <div className="flex items-center justify-between gap-3 border-b border-border bg-background px-4 py-2.5">
        <div>
          <p className="text-xs font-semibold">Pré-visualização ao vivo</p>
          <p className="text-[11px] text-muted-foreground">Rascunho isolado · nenhuma cobrança</p>
        </div>
        <span className="rounded-full bg-success/15 px-2 py-1 text-[10px] font-bold text-success">Atualiza ao digitar</span>
      </div>
      <div className={`mx-auto transition-[width] ${device === "mobile" ? "w-[375px] max-w-full" : "w-full"}`}>
        {tab === "loja" || tab === "produtos" ? (
          <StorePreview content={content} editMode={editMode} onEdit={onEdit} onNavigate={onNavigate} onAdd={addProduct} />
        ) : tab === "pagina" ? (
          <ProductPreview key={selectedProduct.id} content={content} product={selectedProduct} editMode={editMode} onEdit={onEdit} onNavigate={onNavigate} onAdd={addProduct} />
        ) : tab === "carrinho" ? (
          <CartPreview content={content} cart={cart} updateCart={updateCart} editMode={editMode} onEdit={onEdit} onNavigate={onNavigate} />
        ) : (
          <CheckoutPreview content={content} product={selectedProduct} cart={cart} editMode={editMode} onEdit={onEdit} onNavigate={onNavigate} />
        )}
      </div>
      {added && tab !== "checkout" && (
        <button type="button" onClick={() => { setAdded(""); onNavigate("carrinho"); }} className="sticky bottom-3 mx-auto mb-3 flex w-[calc(100%-24px)] max-w-md items-center justify-between rounded-lg bg-foreground px-4 py-3 text-left text-xs font-semibold text-background shadow-lg">
          <span className="line-clamp-1">{added} foi para o carrinho de demonstração.</span><span className="ml-2 shrink-0">Ver carrinho ›</span>
        </button>
      )}
    </div>
  );
}

function StorePreview({ content, editMode, onEdit, onNavigate, onAdd }: {
  content: StoreContent; editMode: boolean; onEdit: (target: EditorTarget) => void; onNavigate: (tab: EditorTab, productId?: string) => void; onAdd: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [section, setSection] = useState(0);
  const products = content.products.filter((item) => item.visible);
  const categories = [...new Set(products.map((item) => item.category).filter(Boolean))];
  const visible = products.filter((item) => (!query || item.title.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"))) && (!category || item.category === category));
  const store = content.store;
  const target = (fieldId: string, label: string): EditorTarget => ({ tab: "loja", fieldId, label });

  return (
    <div className="mx-auto min-h-[700px] max-w-md bg-background pb-10 shadow-sm">
      {store.topNotice && <Editable target={target("store-topNotice", "aviso no topo")} editMode={editMode} onEdit={onEdit}><p className="px-4 py-2 text-center text-[11px] font-medium" style={{ ...accentStyle(store.primaryColor), color: "var(--primary-foreground)" }}>{store.topNotice}</p></Editable>}
      <div className="px-3 pb-4 pt-3" style={accentStyle(store.primaryColor)}>
        <header className="flex items-center justify-between" style={{ color: "var(--primary-foreground)" }}>
          <button type="button" aria-label="Voltar na prévia" onClick={() => { setSection(0); setCategory(""); }}><ChevronLeft className="size-5" /></button>
          <Editable target={target("store-headerLabel", "cabeçalho")} editMode={editMode} onEdit={onEdit}><span className="text-xs font-bold">{store.headerLabel}</span></Editable>
          <button type="button" aria-label="Abrir carrinho de demonstração" onClick={() => onNavigate("carrinho")}><ShoppingBag className="size-5" /></button>
        </header>
        <div className="mt-3 rounded-xl bg-card p-3 text-card-foreground shadow-sm">
          <div className="flex items-center gap-3">
            <Editable target={target("store-logoUrl", "logotipo")} editMode={editMode} onEdit={onEdit}>
              {store.logoUrl ? <img src={store.logoUrl} alt={`Logo ${store.name}`} className="size-14 rounded-full object-contain" /> : <ImageIcon className="size-14 p-3 text-muted-foreground" />}
            </Editable>
            <div className="min-w-0 flex-1">
              <Editable target={target("store-name", "nome da loja")} editMode={editMode} onEdit={onEdit}><p data-preview-store-name className="truncate text-lg font-bold">{store.name}</p></Editable>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><BadgeCheck className="size-3.5 text-brand" /> Loja verificada</p>
            </div>
            <button type="button" className="rounded-full px-4 py-1.5 text-xs font-bold" style={{ ...accentStyle(store.primaryColor), color: "var(--primary-foreground)" }}>Seguir</button>
          </div>
          <Editable target={target("store-institutionalText", "texto institucional")} editMode={editMode} onEdit={onEdit} className="mt-2"><p className="text-xs leading-relaxed text-muted-foreground">{store.institutionalText}</p></Editable>
        </div>
      </div>

      {store.coverUrl && <Editable target={target("store-coverUrl", "imagem de capa")} editMode={editMode} onEdit={onEdit} className="mx-3 mt-3 overflow-hidden"><img src={store.coverUrl} alt="Capa da loja" className="h-32 w-full rounded-lg object-cover" /></Editable>}
      {store.banners.map((banner, index) => banner.imageUrl && (
        <Editable key={banner.id} target={target(`store-banner-${index}-imageUrl`, `banner ${index + 1}`)} editMode={editMode} onEdit={onEdit} className="mx-3 mt-3 overflow-hidden">
          <div className="relative"><img src={banner.imageUrl} alt={banner.title} className="max-h-44 w-full rounded-lg object-cover" /><span className="absolute bottom-2 left-2 rounded bg-background/90 px-2 py-1 text-xs font-bold">{banner.title}</span></div>
        </Editable>
      ))}

      <div className="flex gap-2 overflow-x-auto px-3 py-3">
        {store.coupons.map((coupon, index) => <Editable key={coupon.id} target={target(`store-coupon-${index}-title`, `cupom ${index + 1}`)} editMode={editMode} onEdit={onEdit} className="min-w-[210px] flex-1">
          <div className="h-full rounded-lg border border-brand/20 bg-brand/5 p-2.5"><p className="text-xs font-bold">{coupon.title}</p><p className="mt-0.5 text-[10px] text-muted-foreground">{coupon.description}</p><p className="mt-1 text-xs font-bold" style={accentText(store.primaryColor)}>{coupon.value}</p></div>
        </Editable>)}
      </div>

      <div className="px-3 pb-3"><label className="relative block"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><input value={query} onChange={(event) => { setQuery(event.target.value); setSection(1); }} placeholder="Buscar produtos" aria-label="Buscar na prévia" className="h-10 w-full rounded-md border border-border bg-background pl-9 pr-3 text-sm" /></label></div>
      <nav className="flex border-b border-border">
        {store.navigation.map((label, index) => <Editable key={`${index}-${label}`} target={target(`store-navigation-${index}`, `navegação ${index + 1}`)} editMode={editMode} onEdit={onEdit} className="flex-1"><button type="button" onClick={() => { setSection(index); if (index !== 2) setCategory(""); }} className={`w-full px-1 py-3 text-xs font-semibold ${section === index ? "border-b-2 border-foreground" : "text-muted-foreground"}`}>{label}</button></Editable>)}
      </nav>

      {section === 2 ? <div className="divide-y divide-border px-3">{categories.map((name) => <button type="button" key={name} onClick={() => { setCategory(name); setSection(1); }} className="flex w-full justify-between py-4 text-left text-sm font-medium"><span>{name}</span><span>{products.filter((item) => item.category === name).length} produtos ›</span></button>)}</div> : (
        <main className="px-3 pt-4">
          <div className="mb-3 flex items-center justify-between"><Editable target={target("store-promoText", "texto promocional")} editMode={editMode} onEdit={onEdit}><h2 className="text-sm font-bold">{store.promoText}</h2></Editable>{category && <button type="button" className="text-xs text-muted-foreground" onClick={() => setCategory("")}>Limpar categoria</button>}</div>
          {visible.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Nenhum produto visível nesta seleção.</p> : <div className="grid grid-cols-2 gap-3">
            {visible.map((product) => <article key={product.id} className="overflow-hidden rounded-lg border border-border bg-card">
              <Editable target={{ tab: "produtos", productId: product.id, fieldId: "product-image", label: `foto de ${product.title}` }} editMode={editMode} onEdit={onEdit}>
                <button type="button" className="block w-full" onClick={() => onNavigate("pagina", product.id)}>{product.images[0] ? <img data-preview-product-image={product.id} src={product.images[0]} alt={product.title} className="aspect-square w-full object-contain" /> : <span className="grid aspect-square place-items-center bg-muted"><ImageIcon className="size-8 text-muted-foreground" /></span>}</button>
              </Editable>
              <div className="p-2.5">
                <Editable target={{ tab: "produtos", productId: product.id, fieldId: "product-title", label: `título de ${product.title}` }} editMode={editMode} onEdit={onEdit}><button type="button" onClick={() => onNavigate("pagina", product.id)} className="line-clamp-2 text-left text-xs font-semibold leading-snug" data-preview-product-title={product.id}>{product.title}</button></Editable>
                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground"><Star className="size-3 fill-star text-star" /> {product.rating.toFixed(1)} · {product.reviewsTotal} avaliações</p>
                <Editable target={{ tab: "produtos", productId: product.id, fieldId: "product-price", label: `preço de ${product.title}` }} editMode={editMode} onEdit={onEdit} className="mt-1"><p className="text-lg font-bold" style={accentText(store.primaryColor)}>{currency(product.price)}</p><p className="text-[10px] text-muted-foreground line-through">{currency(product.originalPrice)}</p></Editable>
                <button type="button" onClick={() => onAdd(product.id)} className="mt-2 w-full rounded-md py-1.5 text-[11px] font-bold" style={{ ...accentStyle(store.primaryColor), color: "var(--primary-foreground)" }}>Adicionar</button>
              </div>
            </article>)}
          </div>}
        </main>
      )}
      <p className="px-3 pt-7 text-center text-[11px] text-muted-foreground">Pagamento seguro · Devolução gratuita em 30 dias</p>
    </div>
  );
}

function ProductPreview({ content, product, editMode, onEdit, onNavigate, onAdd }: {
  content: StoreContent; product: StoreEditorProduct; editMode: boolean; onEdit: (target: EditorTarget) => void; onNavigate: (tab: EditorTab, productId?: string) => void; onAdd: (id: string) => void;
}) {
  const [variation, setVariation] = useState(0);
  const [image, setImage] = useState(0);
  const selectedVariation = product.variations[variation];
  const gallery = selectedVariation?.images.length ? selectedVariation.images : product.images;
  const settings = content.productPage;
  const target = (fieldId: string, label: string): EditorTarget => ({ tab: "pagina", productId: product.id, fieldId, label });
  const recommendations = content.products.filter((item) => item.visible && item.id !== product.id && (product.recommendations.length ? product.recommendations.includes(item.id) : true)).slice(0, 4);
  const galleryBlock = <Editable target={target("product-image", "galeria do produto")} editMode={editMode} onEdit={onEdit}>
    <div className="bg-card">{gallery[image] || gallery[0] ? <img data-preview-product-image={product.id} src={gallery[image] ?? gallery[0]} alt={product.title} className="aspect-square w-full object-contain" /> : <span className="grid aspect-square place-items-center bg-muted"><ImageIcon className="size-12 text-muted-foreground" /></span>}
      {gallery.length > 1 && <div className="flex gap-2 overflow-x-auto p-3">{gallery.map((src, index) => <button type="button" key={`${src}-${index}`} onClick={() => setImage(index)} className={`size-12 shrink-0 overflow-hidden rounded border ${index === image ? "border-brand" : "border-border"}`}><img src={src} alt="" className="h-full w-full object-cover" /></button>)}</div>}
    </div>
  </Editable>;
  const detailsBlock = <div className="bg-card p-4">
    <Editable target={target("product-title", "título do produto")} editMode={editMode} onEdit={onEdit}><h1 data-preview-product-title={product.id} className="text-base font-bold leading-snug">{product.title}</h1></Editable>
    <p className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><Star className="size-3.5 fill-star text-star" /> {product.rating.toFixed(1)} · {product.reviewsTotal} avaliações</p>
    <Editable target={target("product-price", "preço do produto")} editMode={editMode} onEdit={onEdit} className="mt-3"><div className="flex flex-wrap items-end gap-2"><span className="text-2xl font-extrabold" style={accentText(settings.accentColor)}>{currency(product.price)}</span><span className="text-xs text-muted-foreground line-through">{currency(product.originalPrice)}</span><span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ ...accentStyle(settings.accentColor), color: "var(--primary-foreground)" }}>-{product.discountPercent}%</span></div></Editable>
  </div>;

  return <div className="mx-auto min-h-[700px] max-w-md bg-muted/50 pb-8">
    <header className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-background px-3 py-3"><button type="button" aria-label="Voltar à loja na prévia" onClick={() => onNavigate("loja")}><ChevronLeft className="size-5" /></button><span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">{product.title}</span><button type="button" aria-label="Carrinho de demonstração" onClick={() => onNavigate("carrinho")}><ShoppingBag className="size-5" /></button></header>
    {settings.layout === "gallery-first" ? <>{galleryBlock}{detailsBlock}</> : <>{detailsBlock}{galleryBlock}</>}
    {product.variations.length > 0 && <section className="mt-2 bg-card p-4"><div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-bold">Variações</h2><Editable target={target("product-variations", "variações")} editMode={editMode} onEdit={onEdit}><span className="text-[10px] text-muted-foreground">Editar</span></Editable></div><div className="flex flex-wrap gap-2">{product.variations.map((item, index) => <button type="button" key={`${item.name}-${index}`} onClick={() => { setVariation(index); setImage(0); }} className={`rounded-full border px-3 py-1.5 text-xs ${variation === index ? "border-brand text-brand" : "border-border"}`}>{item.name}</button>)}</div></section>}
    <section className="mt-2 flex gap-3 bg-card p-4"><Editable target={target("productPage-cartButtonText", "botão do carrinho")} editMode={editMode} onEdit={onEdit} className="flex-1"><button type="button" onClick={() => onAdd(product.id)} className="h-11 w-full rounded-full border border-brand text-sm font-bold text-brand">{settings.cartButtonText}</button></Editable><Editable target={target("productPage-buyButtonText", "botão de compra")} editMode={editMode} onEdit={onEdit} className="flex-1"><button type="button" onClick={() => { onAdd(product.id); onNavigate("checkout", product.id); }} className="h-11 w-full rounded-full text-sm font-bold" style={{ ...accentStyle(settings.accentColor), color: "var(--primary-foreground)" }}>{settings.buyButtonText}</button></Editable></section>
    <section className="mt-2 bg-card p-4"><Editable target={target("product-description", "descrição")} editMode={editMode} onEdit={onEdit}><h2 className="text-sm font-bold">Descrição do produto</h2><div className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">{product.description || "Sem descrição."}</div></Editable></section>
    {(product.features.length > 0 || product.specs.length > 0) && <section className="mt-2 bg-card p-4"><h2 className="text-sm font-bold">Características e especificações</h2><ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">{product.features.map((feature, index) => <li key={`${feature}-${index}`}>✓ {feature}</li>)}</ul><dl className="mt-3 divide-y divide-border">{product.specs.map((spec, index) => <div key={`${spec.label}-${index}`} className="flex justify-between gap-4 py-2 text-xs"><dt className="text-muted-foreground">{spec.label}</dt><dd className="text-right font-medium">{spec.value}</dd></div>)}</dl></section>}
    {settings.showReviews && <section className="mt-2 bg-card p-4"><div className="flex items-center justify-between"><h2 className="text-sm font-bold">Avaliações ({product.reviewsTotal})</h2><span className="flex items-center gap-1 text-xs"><Star className="size-3.5 fill-star text-star" /> {product.rating.toFixed(1)}</span></div>{product.reviewHighlights.slice(0, 2).map((review, index) => <p key={index} className="mt-3 rounded-lg bg-muted/60 p-3 text-xs leading-relaxed text-muted-foreground">“{review}”</p>)}</section>}
    {settings.showRecommendations && recommendations.length > 0 && <section className="mt-2 bg-card p-4"><h2 className="mb-3 text-sm font-bold">Você também pode gostar</h2><div className="grid grid-cols-2 gap-3">{recommendations.map((item) => <button type="button" key={item.id} onClick={() => onNavigate("pagina", item.id)} className="text-left"><img src={item.images[0]} alt={item.title} className="aspect-square w-full rounded-lg object-contain" /><span className="mt-1 line-clamp-2 text-xs">{item.title}</span><span className="mt-1 block text-sm font-bold" style={accentText(settings.accentColor)}>{currency(item.price)}</span></button>)}</div></section>}
  </div>;
}

interface DemoCartItem { productId: string; quantity: number }
function CartPreview({ content, cart, updateCart, editMode, onEdit, onNavigate }: {
  content: StoreContent; cart: DemoCartItem[]; updateCart: React.Dispatch<import("@/lib/store-editor-content").DemoCartAction>; editMode: boolean; onEdit: (target: EditorTarget) => void; onNavigate: (tab: EditorTab, productId?: string) => void;
}) {
  const [addId, setAddId] = useState(content.products.find((item) => item.visible)?.id ?? "");
  const [coupon, setCoupon] = useState("");
  const settings = content.cart;
  const rows = cart.flatMap((item) => { const product = content.products.find((p) => p.id === item.productId); return product ? [{ ...item, product }] : []; });
  const total = rows.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const target = (fieldId: string, label: string): EditorTarget => ({ tab: "carrinho", fieldId, label });
  return <div className="mx-auto min-h-[700px] max-w-md bg-muted/50 pb-32">
    <header className="flex items-center gap-2 border-b border-border bg-background px-3 py-3"><button type="button" aria-label="Voltar à loja na prévia" onClick={() => onNavigate("loja")}><ChevronLeft className="size-5" /></button><Editable target={target("cart-title", "cabeçalho do carrinho")} editMode={editMode} onEdit={onEdit}><h1 className="text-base font-bold">{settings.title} ({rows.reduce((sum, item) => sum + item.quantity, 0)})</h1></Editable></header>
    <div className="m-3 flex items-center gap-2 rounded-lg border border-teal-border bg-teal-soft p-3 text-teal-fg"><Truck className="size-5" /><Editable target={target("cart-freeShippingText", "texto do frete")} editMode={editMode} onEdit={onEdit}><span className="text-xs font-semibold">{settings.freeShippingText}</span></Editable></div>
    <div className="mx-3 mb-3 flex gap-2 rounded-lg border border-dashed border-border bg-background p-2"><select aria-label="Produto para adicionar à demonstração" value={addId} onChange={(event) => setAddId(event.target.value)} className="min-w-0 flex-1 bg-transparent px-2 text-xs">{content.products.filter((item) => item.visible).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select><button type="button" disabled={!addId} onClick={() => updateCart({ type: "add", productId: addId })} className="rounded-md bg-secondary px-3 py-2 text-xs font-bold">Adicionar</button></div>
    {rows.length === 0 ? <div className="px-6 py-16 text-center"><ShoppingBag className="mx-auto size-12 text-muted-foreground" /><Editable target={target("cart-emptyText", "carrinho vazio")} editMode={editMode} onEdit={onEdit}><p className="mt-4 text-sm font-semibold">{settings.emptyText}</p></Editable><button type="button" onClick={() => onNavigate("loja")} className="mt-5 rounded-full px-7 py-2.5 text-sm font-bold" style={{ ...accentStyle(settings.accentColor), color: "var(--primary-foreground)" }}>{settings.emptyButtonText}</button></div> : <main className="space-y-3 px-3">{rows.map(({ product, quantity }) => <section key={product.id} className={`rounded-xl bg-background shadow-sm ${settings.itemLayout === "compact" ? "p-2" : "p-3"}`}><div className="flex gap-3"><Editable target={{ tab: "produtos", productId: product.id, fieldId: "product-image", label: `foto de ${product.title}` }} editMode={editMode} onEdit={onEdit}><img src={product.images[0]} alt={product.title} className={`${settings.itemLayout === "compact" ? "size-16" : "size-20"} rounded-lg object-contain`} /></Editable><div className="min-w-0 flex-1"><div className="flex items-start gap-2"><button type="button" onClick={() => onNavigate("pagina", product.id)} className="line-clamp-2 flex-1 text-left text-xs font-semibold">{product.title}</button><button type="button" aria-label={`Remover ${product.title} da demonstração`} onClick={() => updateCart({ type: "remove", productId: product.id })}><Trash2 className="size-4 text-muted-foreground" /></button></div><p className="mt-1 text-base font-bold" style={accentText(settings.accentColor)}>{currency(product.price)}</p><div className="mt-2 ml-auto flex w-fit items-center rounded-lg border border-border"><button type="button" aria-label={`Diminuir ${product.title}`} onClick={() => updateCart({ type: "quantity", productId: product.id, quantity: quantity - 1 })} className="grid size-7 place-items-center"><Minus className="size-3" /></button><span className="w-7 text-center text-xs font-bold">{quantity}</span><button type="button" aria-label={`Aumentar ${product.title}`} onClick={() => updateCart({ type: "quantity", productId: product.id, quantity: quantity + 1 })} className="grid size-7 place-items-center"><Plus className="size-3" /></button></div></div></div></section>)}
      <Editable target={target("cart-couponLabel", "cupom do carrinho")} editMode={editMode} onEdit={onEdit}><label className="block rounded-xl bg-background p-3 text-xs font-semibold">{settings.couponLabel}<input value={coupon} onChange={(event) => setCoupon(event.target.value)} placeholder="Digite para visualizar" className="mt-2 h-9 w-full rounded-md border border-border px-3 font-normal" /></label></Editable>
      {settings.showSummary && <section className="rounded-xl bg-background p-4"><Editable target={target("cart-subtotalLabel", "subtotal")} editMode={editMode} onEdit={onEdit}><div className="flex justify-between text-sm"><span className="font-semibold">{settings.subtotalLabel}</span><span className="font-bold">{currency(total)}</span></div></Editable><div className="mt-2 flex justify-between text-xs text-muted-foreground"><span>Frete</span><span>Grátis</span></div></section>}
      <button type="button" onClick={() => { updateCart({ type: "clear" }); setCoupon(""); }} className="w-full py-2 text-xs text-muted-foreground underline">Esvaziar carrinho de demonstração</button>
    </main>}
    {rows.length > 0 && <footer className="sticky bottom-0 mt-4 flex items-center gap-3 border-t border-border bg-background p-4"><div className="flex-1"><p className="text-lg font-extrabold" style={accentText(settings.accentColor)}>{currency(total)}</p><p className="text-[10px] text-teal-strong">Frete grátis</p></div><Editable target={target("cart-checkoutButtonText", "botão finalizar")} editMode={editMode} onEdit={onEdit}><button type="button" onClick={() => onNavigate("checkout", rows[0]!.product.id)} className="rounded-full px-5 py-3 text-sm font-bold" style={{ ...accentStyle(settings.accentColor), color: "var(--primary-foreground)" }}>{settings.checkoutButtonText}</button></Editable></footer>}
  </div>;
}

function CheckoutPreview({ content, product, cart, editMode, onEdit, onNavigate }: {
  content: StoreContent; product: StoreEditorProduct; cart: DemoCartItem[]; editMode: boolean; onEdit: (target: EditorTarget) => void; onNavigate: (tab: EditorTab, productId?: string) => void;
}) {
  const settings = content.checkout;
  const target = (fieldId: string, label: string): EditorTarget => ({ tab: "checkout", fieldId, label });
  const first = content.products.find((item) => item.id === cart[0]?.productId) ?? product;
  const quantity = cart.find((item) => item.productId === first.id)?.quantity ?? 1;
  const address = <section className={`mt-2 bg-background p-4 ${settings.addressStyle === "card" ? "mx-3 rounded-xl shadow-sm" : ""}`}><div className="flex items-center justify-between"><h2 className="text-sm font-bold">Endereço de envio</h2><Editable target={target("checkout-addressStyle", "campos de endereço")} editMode={editMode} onEdit={onEdit}><span className="text-[10px] text-muted-foreground">Aparência</span></Editable></div><div className="mt-3 grid grid-cols-2 gap-2"><input aria-label="Nome fictício da prévia" readOnly value="Cliente de demonstração" className="col-span-2 h-9 rounded-md border border-border px-3 text-xs" /><input aria-label="CEP fictício da prévia" readOnly value="00000-000" className="h-9 rounded-md border border-border px-3 text-xs" /><input aria-label="Cidade fictícia da prévia" readOnly value="Cidade exemplo" className="h-9 rounded-md border border-border px-3 text-xs" /><input aria-label="Endereço fictício da prévia" readOnly value="Rua de demonstração, 123" className="col-span-2 h-9 rounded-md border border-border px-3 text-xs" /></div></section>;
  const summary = <section className="mt-2 bg-background p-4"><Editable target={target("checkout-summaryTitle", "resumo do pedido")} editMode={editMode} onEdit={onEdit}><h2 className="text-sm font-bold">{settings.summaryTitle}</h2></Editable><div className="mt-3 flex gap-3">{settings.showProductImage && <Editable target={{ tab: "produtos", productId: first.id, fieldId: "product-image", label: "imagem do produto no checkout" }} editMode={editMode} onEdit={onEdit}>{first.images[0] ? <img src={first.images[0]} alt={first.title} className="size-20 rounded-lg object-contain" /> : <ImageIcon className="size-20 p-4 text-muted-foreground" />}</Editable>}<div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-semibold">{first.title}</p><p className="mt-1 text-xs text-muted-foreground">Quantidade: {quantity}</p><p className="mt-2 text-base font-bold" style={accentText(settings.accentColor)}>{currency(first.price * quantity)}</p></div></div><div className="mt-3 flex justify-between border-t border-border pt-3 text-sm font-bold"><span>Total</span><span>{currency(first.price * quantity)}</span></div></section>;
  return <div className="mx-auto min-h-[700px] max-w-md bg-muted/50 pb-8">
    <header className="flex items-center gap-2 border-b border-border bg-background px-3 py-3"><button type="button" aria-label="Voltar ao carrinho de demonstração" onClick={() => onNavigate("carrinho")}><ChevronLeft className="size-5" /></button><Editable target={target("checkout-title", "título do checkout")} editMode={editMode} onEdit={onEdit} className="flex-1"><h1 className="text-center text-sm font-bold">{settings.title}</h1></Editable><span className="w-5" /></header>
    <div className="flex items-center gap-2 bg-background px-4 py-3"><Editable target={target("checkout-logoUrl", "logotipo do checkout")} editMode={editMode} onEdit={onEdit}>{settings.logoUrl ? <img src={settings.logoUrl} alt={`Logo ${content.store.name}`} className="size-9 rounded-full object-contain" /> : <ImageIcon className="size-9" />}</Editable><div><p className="text-xs font-bold">{content.store.name}</p><Editable target={target("checkout-subtitle", "subtítulo")} editMode={editMode} onEdit={onEdit}><p className="text-[10px] text-muted-foreground">{settings.subtitle}</p></Editable></div></div>
    <p className="bg-info/10 px-4 py-2 text-center text-[10px] font-medium text-info">Prévia com dados fictícios · não gera pedido nem Pix</p>
    {settings.bannerUrl && <Editable target={target("checkout-bannerUrl", "banner do checkout")} editMode={editMode} onEdit={onEdit} className="m-3"><img src={settings.bannerUrl} alt="Banner do checkout" className="max-h-36 w-full rounded-lg object-cover" /></Editable>}
    {settings.layout === "address-first" ? <>{address}{summary}</> : <>{summary}{address}</>}
    <section className="mt-2 bg-background p-4"><Editable target={target("checkout-paymentTitle", "método de pagamento")} editMode={editMode} onEdit={onEdit}><h2 className="text-sm font-bold">{settings.paymentTitle}</h2></Editable><div className="mt-3 flex items-center gap-3 rounded-lg border border-brand bg-brand/5 p-3"><span className="grid size-8 place-items-center rounded-full bg-pix text-pix-foreground text-xs font-bold">Pix</span><div><p className="text-xs font-bold">Pix</p><p className="text-[10px] text-muted-foreground">Aprovação após confirmação do pagamento</p></div><ShieldCheck className="ml-auto size-5 text-success" /></div><Editable target={target("checkout-helpText", "texto explicativo")} editMode={editMode} onEdit={onEdit}><p className="mt-3 text-xs leading-relaxed text-muted-foreground">{settings.helpText}</p></Editable></section>
    <Editable target={target("checkout-buttonText", "botão do checkout")} editMode={editMode} onEdit={onEdit} className="m-4"><button type="button" onClick={() => undefined} className="h-12 w-full rounded-full text-sm font-bold" style={{ ...accentStyle(settings.accentColor), color: "var(--primary-foreground)" }}>{settings.buttonText}</button><p className="mt-2 text-center text-[10px] text-muted-foreground">Botão visual da prévia, sem comunicação com as gateways.</p></Editable>
  </div>;
}
