import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, ImagePlus, Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  createDraftProduct,
  duplicateEditorProduct,
  moveEditorProduct,
  updateEditorProduct,
  type EditorCoupon,
  type StoreContent,
  type StoreEditorProduct,
} from "@/lib/store-editor-content";
import type { EditorTab } from "./EditorPreview";

const inputClass = "mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-brand focus:ring-1 focus:ring-brand";

interface FieldsProps {
  content: StoreContent;
  tab: EditorTab;
  selectedProductId: string;
  onSelectProduct: (id: string) => void;
  onChange: (content: StoreContent) => void;
}

async function imageFileToDataUrl(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("Escolha um arquivo de imagem.");
  if (file.size > 8 * 1024 * 1024) throw new Error("A imagem deve ter no máximo 8 MB.");
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error("Formato de imagem não suportado."));
    element.src = source;
  });
  const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.82);
}

function Field({ id, label, value, onChange, type = "text", min, max, step }: {
  id: string; label: string; value: string | number; onChange: (value: string) => void; type?: string; min?: number; max?: number; step?: number;
}) {
  return <label htmlFor={id} className="block text-xs font-semibold">{label}<input id={id} type={type} min={min} max={max} step={step} className={inputClass} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function TextArea({ id, label, value, onChange, rows = 4, placeholder }: {
  id: string; label: string; value: string; onChange: (value: string) => void; rows?: number; placeholder?: string;
}) {
  return <label htmlFor={id} className="block text-xs font-semibold">{label}<textarea id={id} rows={rows} placeholder={placeholder} className={`${inputClass} resize-y leading-relaxed`} value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return <label htmlFor={id} className="block text-xs font-semibold">{label}<span className="mt-1 flex gap-2"><input id={id} type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#ee4d2d"} onChange={(event) => onChange(event.target.value)} className="h-10 w-12 rounded-md border border-input bg-background p-1" /><input aria-label={`${label} em hexadecimal`} value={value} onChange={(event) => onChange(event.target.value)} className={`${inputClass} mt-0`} /></span></label>;
}

function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return <label htmlFor={id} className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-xs font-semibold"><span>{label}</span><input id={id} type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="size-4 accent-brand" /></label>;
}

function SelectField({ id, label, value, onChange, options }: { id: string; label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <label htmlFor={id} className="block text-xs font-semibold">{label}<select id={id} value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}

function Section({ title, children, description }: { title: string; children: ReactNode; description?: string }) {
  return <section className="space-y-3 border-b border-border pb-5 last:border-0"><div><h2 className="text-sm font-bold">{title}</h2>{description && <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{description}</p>}</div>{children}</section>;
}

function ImageField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true); setError("");
    try { onChange(await imageFileToDataUrl(file)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível carregar a imagem."); }
    finally { setBusy(false); event.target.value = ""; }
  };
  return <div className="space-y-2"><Field id={id} label={label} value={value.startsWith("data:") ? "Imagem carregada neste rascunho" : value} onChange={onChange} />
    <input ref={fileRef} id={`${id}-file`} aria-label={`${label} — escolher arquivo`} type="file" accept="image/*" className="hidden" onChange={upload} />
    <div className="flex items-center gap-2"><button type="button" disabled={busy} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold disabled:opacity-50"><ImagePlus className="size-4" />{busy ? "Preparando imagem…" : "Enviar imagem"}</button>{value && <img src={value} alt={`Prévia: ${label}`} className="size-10 rounded-md border border-border object-cover" />}</div>
    {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
  </div>;
}

export function EditorFields({ content, tab, selectedProductId, onSelectProduct, onChange }: FieldsProps) {
  const selected = content.products.find((item) => item.id === selectedProductId) ?? content.products[0];
  const setStore = (patch: Partial<StoreContent["store"]>) => onChange({ ...content, store: { ...content.store, ...patch } });
  const setProductPage = (patch: Partial<StoreContent["productPage"]>) => onChange({ ...content, productPage: { ...content.productPage, ...patch } });
  const setCart = (patch: Partial<StoreContent["cart"]>) => onChange({ ...content, cart: { ...content.cart, ...patch } });
  const setCheckout = (patch: Partial<StoreContent["checkout"]>) => onChange({ ...content, checkout: { ...content.checkout, ...patch } });
  const setProduct = (id: string, patch: Partial<StoreEditorProduct>) => onChange(updateEditorProduct(content, id, patch));

  if (!selected) return <button type="button" onClick={() => { const product = createDraftProduct(0); onChange({ ...content, products: [product] }); onSelectProduct(product.id); }} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Adicionar primeiro produto</button>;

  if (tab === "loja") return <div className="space-y-5">
    <Section title="Identidade da loja" description="Os dados já partem da loja atual. Cada tecla atualiza a prévia ao lado.">
      <Field id="store-name" label="Nome da loja" value={content.store.name} onChange={(name) => setStore({ name })} />
      <ImageField id="store-logoUrl" label="Logotipo" value={content.store.logoUrl} onChange={(logoUrl) => setStore({ logoUrl })} />
      <ImageField id="store-coverUrl" label="Imagem de capa" value={content.store.coverUrl} onChange={(coverUrl) => setStore({ coverUrl })} />
      <ColorField id="store-primaryColor" label="Cor principal da loja" value={content.store.primaryColor} onChange={(primaryColor) => setStore({ primaryColor })} />
    </Section>
    <Section title="Textos e cabeçalho">
      <Field id="store-topNotice" label="Aviso no topo" value={content.store.topNotice} onChange={(topNotice) => setStore({ topNotice })} />
      <TextArea id="store-institutionalText" label="Texto institucional" value={content.store.institutionalText} onChange={(institutionalText) => setStore({ institutionalText })} rows={3} />
      <Field id="store-headerLabel" label="Texto do cabeçalho" value={content.store.headerLabel} onChange={(headerLabel) => setStore({ headerLabel })} />
      <Field id="store-promoText" label="Texto promocional" value={content.store.promoText} onChange={(promoText) => setStore({ promoText })} />
      {content.store.navigation.map((label, index) => <Field key={index} id={`store-navigation-${index}`} label={`Navegação ${index + 1}`} value={label} onChange={(value) => setStore({ navigation: content.store.navigation.map((item, i) => i === index ? value : item) })} />)}
    </Section>
    <Section title="Banners" description="Adicione, troque ou remova imagens sem alterar a loja publicada.">
      {content.store.banners.map((banner, index) => <div key={banner.id} className="space-y-3 rounded-lg border border-border p-3"><div className="flex items-center justify-between"><p className="text-xs font-bold">Banner {index + 1}</p><button type="button" aria-label={`Remover banner ${index + 1}`} onClick={() => setStore({ banners: content.store.banners.filter((item) => item.id !== banner.id) })}><Trash2 className="size-4 text-muted-foreground" /></button></div><Field id={`store-banner-${index}-title`} label="Título" value={banner.title} onChange={(title) => setStore({ banners: content.store.banners.map((item) => item.id === banner.id ? { ...item, title } : item) })} /><ImageField id={`store-banner-${index}-imageUrl`} label="Imagem" value={banner.imageUrl} onChange={(imageUrl) => setStore({ banners: content.store.banners.map((item) => item.id === banner.id ? { ...item, imageUrl } : item) })} /><Field id={`store-banner-${index}-link`} label="Link (opcional)" value={banner.link} onChange={(link) => setStore({ banners: content.store.banners.map((item) => item.id === banner.id ? { ...item, link } : item) })} /></div>)}
      <button type="button" onClick={() => setStore({ banners: [...content.store.banners, { id: `banner-${Date.now()}`, title: "Novo banner", imageUrl: "", link: "" }] })} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"><Plus className="size-4" />Adicionar banner</button>
    </Section>
    <Section title="Cupons">
      {content.store.coupons.map((coupon, index) => <div key={coupon.id} className="space-y-3 rounded-lg border border-border p-3"><div className="flex items-center justify-between"><p className="text-xs font-bold">Cupom {index + 1}</p><button type="button" aria-label={`Remover cupom ${index + 1}`} onClick={() => setStore({ coupons: content.store.coupons.filter((item) => item.id !== coupon.id) })}><Trash2 className="size-4 text-muted-foreground" /></button></div><CouponFields coupon={coupon} index={index} onChange={(next) => setStore({ coupons: content.store.coupons.map((item) => item.id === coupon.id ? next : item) })} /></div>)}
      <button type="button" onClick={() => setStore({ coupons: [...content.store.coupons, { id: `coupon-${Date.now()}`, title: "Novo cupom", description: "", value: "" }] })} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"><Plus className="size-4" />Adicionar cupom</button>
    </Section>
  </div>;

  if (tab === "carrinho") return <div className="space-y-5">
    <Section title="Cabeçalho e textos" description="Use os controles da própria prévia para adicionar, mudar quantidades e remover itens. Esse carrinho nunca entra no checkout real.">
      <Field id="cart-title" label="Cabeçalho" value={content.cart.title} onChange={(title) => setCart({ title })} />
      <Field id="cart-freeShippingText" label="Texto do frete" value={content.cart.freeShippingText} onChange={(freeShippingText) => setCart({ freeShippingText })} />
      <Field id="cart-couponLabel" label="Campo de cupom" value={content.cart.couponLabel} onChange={(couponLabel) => setCart({ couponLabel })} />
      <Field id="cart-subtotalLabel" label="Rótulo do subtotal" value={content.cart.subtotalLabel} onChange={(subtotalLabel) => setCart({ subtotalLabel })} />
    </Section>
    <Section title="Resumo e botões"><Field id="cart-checkoutButtonText" label="Botão de finalizar" value={content.cart.checkoutButtonText} onChange={(checkoutButtonText) => setCart({ checkoutButtonText })} /><Toggle id="cart-showSummary" label="Mostrar resumo da compra" checked={content.cart.showSummary} onChange={(showSummary) => setCart({ showSummary })} /><SelectField id="cart-itemLayout" label="Organização dos itens" value={content.cart.itemLayout} onChange={(itemLayout) => setCart({ itemLayout: itemLayout === "compact" ? "compact" : "comfortable" })} options={[{ value: "comfortable", label: "Confortável" }, { value: "compact", label: "Compacta" }]} /><ColorField id="cart-accentColor" label="Cor dos preços e botões" value={content.cart.accentColor} onChange={(accentColor) => setCart({ accentColor })} /></Section>
    <Section title="Carrinho vazio"><Field id="cart-emptyText" label="Texto de carrinho vazio" value={content.cart.emptyText} onChange={(emptyText) => setCart({ emptyText })} /><Field id="cart-emptyButtonText" label="Botão de carrinho vazio" value={content.cart.emptyButtonText} onChange={(emptyButtonText) => setCart({ emptyButtonText })} /><p className="text-[11px] text-muted-foreground">Para ver essa tela, toque em “Esvaziar carrinho de demonstração” na prévia.</p></Section>
  </div>;

  if (tab === "checkout") return <div className="space-y-5">
    <Section title="Identidade e textos" description="A prévia usa dados fictícios e não chama Pix, gateways, pedidos ou eventos. O checkout real permanece intacto.">
      <ImageField id="checkout-logoUrl" label="Logotipo" value={content.checkout.logoUrl} onChange={(logoUrl) => setCheckout({ logoUrl })} />
      <Field id="checkout-title" label="Título" value={content.checkout.title} onChange={(title) => setCheckout({ title })} />
      <Field id="checkout-subtitle" label="Subtítulo" value={content.checkout.subtitle} onChange={(subtitle) => setCheckout({ subtitle })} />
      <ImageField id="checkout-bannerUrl" label="Banner" value={content.checkout.bannerUrl} onChange={(bannerUrl) => setCheckout({ bannerUrl })} />
      <ColorField id="checkout-accentColor" label="Cor dos botões e destaques" value={content.checkout.accentColor} onChange={(accentColor) => setCheckout({ accentColor })} />
    </Section>
    <Section title="Resumo e organização"><Field id="checkout-summaryTitle" label="Título do resumo" value={content.checkout.summaryTitle} onChange={(summaryTitle) => setCheckout({ summaryTitle })} /><Toggle id="checkout-showProductImage" label="Mostrar imagem do produto" checked={content.checkout.showProductImage} onChange={(showProductImage) => setCheckout({ showProductImage })} /><SelectField id="checkout-layout" label="Organização dos elementos" value={content.checkout.layout} onChange={(layout) => setCheckout({ layout: layout === "summary-first" ? "summary-first" : "address-first" })} options={[{ value: "address-first", label: "Endereço antes do resumo" }, { value: "summary-first", label: "Resumo antes do endereço" }]} /><SelectField id="checkout-addressStyle" label="Aparência dos campos de endereço" value={content.checkout.addressStyle} onChange={(addressStyle) => setCheckout({ addressStyle: addressStyle === "flat" ? "flat" : "card" })} options={[{ value: "card", label: "Cartão com sombra" }, { value: "flat", label: "Bloco simples" }]} /></Section>
    <Section title="Pagamento"><Field id="checkout-paymentTitle" label="Título dos métodos" value={content.checkout.paymentTitle} onChange={(paymentTitle) => setCheckout({ paymentTitle })} /><TextArea id="checkout-helpText" label="Texto explicativo" value={content.checkout.helpText} onChange={(helpText) => setCheckout({ helpText })} rows={3} /><Field id="checkout-buttonText" label="Texto do botão" value={content.checkout.buttonText} onChange={(buttonText) => setCheckout({ buttonText })} /></Section>
  </div>;

  return <div className="space-y-5">
    {tab === "produtos" ? <Section title="Produtos da loja" description="Produtos existentes mantêm seus identificadores comerciais. Novos e duplicados ficam ocultos até terem integração de compra.">
      <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { const product = createDraftProduct(content.products.length); onChange({ ...content, products: [...content.products, product] }); onSelectProduct(product.id); }} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"><Plus className="size-4" />Adicionar</button><button type="button" onClick={() => { const product = duplicateEditorProduct(selected, content.products.length); onChange({ ...content, products: [...content.products, product] }); onSelectProduct(product.id); }} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-semibold"><Copy className="size-4" />Duplicar selecionado</button></div>
      <div className="max-h-80 space-y-2 overflow-y-auto pr-1">{content.products.map((product, index) => <div key={product.id} className={`rounded-lg border p-2 ${selected.id === product.id ? "border-brand bg-brand/5" : "border-border"}`}><div className="flex items-center gap-2">{product.images[0] ? <img src={product.images[0]} alt="" className="size-11 rounded-md object-cover" /> : <span className="grid size-11 place-items-center bg-muted"><ImagePlus className="size-4" /></span>}<div className="min-w-0 flex-1"><p className="line-clamp-1 text-xs font-semibold">{product.title}</p><p className="text-[10px] text-muted-foreground">R$ {product.price.toFixed(2)} · {product.category}</p><p className="truncate text-[9px] text-muted-foreground">{product.id}</p></div><button type="button" onClick={() => onSelectProduct(product.id)} className="rounded-md border border-border px-2 py-1 text-[10px] font-bold">Editar</button></div><div className="mt-2 flex items-center gap-1"><button type="button" aria-label={`Mover ${product.title} para cima`} disabled={index === 0} onClick={() => onChange(moveEditorProduct(content, product.id, -1))} className="rounded border border-border p-1 disabled:opacity-30"><ArrowUp className="size-3" /></button><button type="button" aria-label={`Mover ${product.title} para baixo`} disabled={index === content.products.length - 1} onClick={() => onChange(moveEditorProduct(content, product.id, 1))} className="rounded border border-border p-1 disabled:opacity-30"><ArrowDown className="size-3" /></button><button type="button" onClick={() => { if (product.isDraft) { onChange({ ...content, products: content.products.filter((item) => item.id !== product.id) }); const next = content.products.find((item) => item.id !== product.id); if (next) onSelectProduct(next.id); } else setProduct(product.id, { visible: !product.visible }); }} className="ml-auto inline-flex items-center gap-1 rounded px-2 py-1 text-[10px] font-semibold text-muted-foreground">{product.isDraft ? <><Trash2 className="size-3" />Remover rascunho</> : product.visible ? <><EyeOff className="size-3" />Ocultar da loja</> : <><Eye className="size-3" />Exibir na loja</>}</button></div></div>)}</div>
    </Section> : <Section title="Página individual" description="Escolha um produto para editar os dados dele. As opções compartilhadas abaixo afetam apenas a apresentação das páginas."><SelectField id="page-product-selector" label="Produto em edição" value={selected.id} onChange={onSelectProduct} options={content.products.map((item) => ({ value: item.id, label: item.title }))} /></Section>}

    <ProductForm product={selected} content={content} onChange={(patch) => setProduct(selected.id, patch)} />

    {tab === "pagina" && <Section title="Componentes compartilhados" description="Mudanças visuais para todas as páginas, sem apagar os dados individuais."><ColorField id="productPage-accentColor" label="Cor dos botões e preços" value={content.productPage.accentColor} onChange={(accentColor) => setProductPage({ accentColor })} /><Field id="productPage-cartButtonText" label="Botão de adicionar ao carrinho" value={content.productPage.cartButtonText} onChange={(cartButtonText) => setProductPage({ cartButtonText })} /><Field id="productPage-buyButtonText" label="Botão de comprar" value={content.productPage.buyButtonText} onChange={(buyButtonText) => setProductPage({ buyButtonText })} /><SelectField id="productPage-layout" label="Organização visual" value={content.productPage.layout} onChange={(layout) => setProductPage({ layout: layout === "details-first" ? "details-first" : "gallery-first" })} options={[{ value: "gallery-first", label: "Galeria antes dos detalhes" }, { value: "details-first", label: "Detalhes antes da galeria" }]} /><Toggle id="productPage-showReviews" label="Mostrar avaliações" checked={content.productPage.showReviews} onChange={(showReviews) => setProductPage({ showReviews })} /><Toggle id="productPage-showRecommendations" label="Mostrar recomendações" checked={content.productPage.showRecommendations} onChange={(showRecommendations) => setProductPage({ showRecommendations })} /></Section>}
  </div>;
}

function CouponFields({ coupon, index, onChange }: { coupon: EditorCoupon; index: number; onChange: (coupon: EditorCoupon) => void }) {
  return <><Field id={`store-coupon-${index}-title`} label="Título" value={coupon.title} onChange={(title) => onChange({ ...coupon, title })} /><Field id={`store-coupon-${index}-description`} label="Descrição" value={coupon.description} onChange={(description) => onChange({ ...coupon, description })} /><Field id={`store-coupon-${index}-value`} label="Valor ou benefício" value={coupon.value} onChange={(value) => onChange({ ...coupon, value })} /></>;
}

function ProductForm({ product, content, onChange }: { product: StoreEditorProduct; content: StoreContent; onChange: (patch: Partial<StoreEditorProduct>) => void }) {
  return <>
    <Section title={`Editando: ${product.shortName ?? product.title}`} description={`Identificador comercial protegido: ${product.id}`}>
      <Field id="product-title" label="Nome do produto" value={product.title} onChange={(title) => onChange({ title })} />
      <ImageField id="product-image" label="Fotografia principal" value={product.images[0] ?? ""} onChange={(image) => onChange({ images: [image, ...product.images.slice(1)] })} />
      <TextArea id="product-gallery" label="Galeria (uma URL por linha)" value={product.images.join("\n")} onChange={(value) => onChange({ images: value.split("\n").map((item) => item.trim()).filter(Boolean) })} rows={4} />
      <TextArea id="product-description" label="Descrição" value={product.description} onChange={(description) => onChange({ description })} rows={6} />
    </Section>
    <Section title="Preços e etiquetas"><div className="grid grid-cols-2 gap-3"><Field id="product-originalPrice" label="Preço exibido" type="number" min={0} step={0.01} value={product.originalPrice} onChange={(value) => onChange({ originalPrice: Math.max(0, Number(value) || 0) })} /><Field id="product-price" label="Preço promocional" type="number" min={0} step={0.01} value={product.price} onChange={(value) => onChange({ price: Math.max(0, Number(value) || 0) })} /></div><Field id="product-discount" label="Desconto (%)" type="number" min={0} max={99} value={product.discountPercent} onChange={(value) => onChange({ discountPercent: Math.min(99, Math.max(0, Number(value) || 0)) })} /><Field id="product-tags" label="Etiquetas (separadas por vírgula)" value={product.tags.join(", ")} onChange={(value) => onChange({ tags: value.split(",").map((item) => item.trim()).filter(Boolean) })} /><Field id="product-category" label="Categoria" value={product.category} onChange={(category) => onChange({ category })} />{product.isDraft ? <p className="rounded-md bg-muted p-3 text-[11px] text-muted-foreground">Produto novo: permanece oculto e sem compra até a integração comercial ser configurada.</p> : <Toggle id="product-visible" label="Exibir na loja" checked={product.visible} onChange={(visible) => onChange({ visible })} />}</Section>
    <Section title="Características e especificações"><TextArea id="product-features" label="Características (uma por linha)" value={product.features.join("\n")} onChange={(value) => onChange({ features: value.split("\n").filter(Boolean) })} rows={4} /><TextArea id="product-specs" label="Especificações (Nome: valor, uma por linha)" value={product.specs.map((item) => `${item.label}: ${item.value}`).join("\n")} onChange={(value) => onChange({ specs: value.split("\n").filter(Boolean).map((line) => { const split = line.indexOf(":"); return split < 0 ? { label: line.trim(), value: "" } : { label: line.slice(0, split).trim(), value: line.slice(split + 1).trim() }; }) })} rows={5} /></Section>
    <Section title="Avaliações"><div className="grid grid-cols-2 gap-3"><Field id="product-rating" label="Nota (0 a 5)" type="number" min={0} max={5} step={0.1} value={product.rating} onChange={(value) => onChange({ rating: Math.min(5, Math.max(0, Number(value) || 0)) })} /><Field id="product-reviewsTotal" label="Total de avaliações" type="number" min={0} value={product.reviewsTotal} onChange={(value) => onChange({ reviewsTotal: Math.max(0, Math.round(Number(value) || 0)) })} /></div><TextArea id="product-reviews" label="Textos das avaliações (separados por linha em branco)" value={product.reviewHighlights.join("\n\n")} onChange={(value) => onChange({ reviewHighlights: value.split(/\n\s*\n/).filter(Boolean) })} rows={6} /></Section>
    <Section title="Variações">{product.variations.map((variation, index) => <div key={index} className="space-y-3 rounded-lg border border-border p-3"><div className="flex justify-between"><p className="text-xs font-bold">Variação {index + 1}</p><button type="button" aria-label={`Remover variação ${index + 1}`} onClick={() => onChange({ variations: product.variations.filter((_, i) => i !== index) })}><Trash2 className="size-4 text-muted-foreground" /></button></div><Field id={index === 0 ? "product-variations" : `product-variation-${index}`} label="Nome" value={variation.name} onChange={(name) => onChange({ variations: product.variations.map((item, i) => i === index ? { ...item, name } : item) })} /><ImageField id={`product-variation-image-${index}`} label="Imagem" value={variation.image} onChange={(image) => onChange({ variations: product.variations.map((item, i) => i === index ? { ...item, image, images: [image, ...item.images.slice(1)] } : item) })} /></div>)}<button type="button" onClick={() => onChange({ variations: [...product.variations, { name: "Nova variação", image: product.images[0] ?? "", images: [...product.images] }] })} className="inline-flex items-center gap-2 rounded-md border border-border px-3 py-2 text-xs font-semibold"><Plus className="size-4" />Adicionar variação</button></Section>
    <Section title="Recomendações" description="Sem seleção, a página sugere os outros produtos visíveis da loja."><div className="space-y-2">{content.products.filter((item) => item.id !== product.id).map((item) => <label key={item.id} className="flex items-start gap-2 text-xs"><input type="checkbox" checked={product.recommendations.includes(item.id)} onChange={(event) => onChange({ recommendations: event.target.checked ? [...product.recommendations, item.id] : product.recommendations.filter((id) => id !== item.id) })} className="mt-0.5 size-4 accent-brand" /><span className="line-clamp-2">{item.title}</span></label>)}</div>{product.recommendations.length > 0 && <button type="button" onClick={() => onChange({ recommendations: [] })} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground"><RotateCcw className="size-3.5" />Voltar às sugestões automáticas</button>}</Section>
  </>;
}
