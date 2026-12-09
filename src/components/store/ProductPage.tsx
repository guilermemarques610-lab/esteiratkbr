import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useHydrated, useLocation } from "@tanstack/react-router";
import {
  ArrowUp,
  BadgeCheck,
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  House,
  MessageCircle,
  Minus,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Share2,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Star,
  Store,
  ThumbsUp,
  Ticket,
  Trash2,
  Truck,
  Video,
  UserRound,
  X,
} from "lucide-react";
import { currency, getProduct, getStoreSuggestions, product as defaultProduct, type Product, type StoreProduct } from "@/data/products";
import { emptyUnitPicks, resolveUnitVariation, unitChoices } from "@/lib/unit-selection";
import { useDialogFocus } from "@/lib/dialog-focus";
import { useCart } from "@/lib/cart";
import { useEditorPreviewVersion } from "@/lib/editor-preview";
import { trackAddToCart, trackClickButton, trackInitiateCheckout } from "@/lib/tiktok";
import ticketImg from "@/assets/ticket.png";
import truckTeal from "@/assets/truck-teal.png";
import tagEstrela from "@/assets/tag-loja.png";
import { StoreLogo } from "./StoreLogo";
import { OfficialTags } from "./OfficialTags";
import { STORE_ENTRY_PRODUCT_ID } from "@/lib/store-entry";
import { catalogSearch, nextProductSearch, previousProductDestination } from "@/lib/product-navigation";
import referencePriceBand from "@/assets/reference-price-band-clean.png.asset.json";
import { Button } from "@/components/ui/button";
import { shareStoreLink } from "@/lib/store-share";
import { StoreInfoDialog } from "./StoreInfoDialog";
import mainVideo from "@/assets/cooktop/video-principal.mp4.asset.json";
import mainVideoCover from "@/assets/cooktop/video-principal-capa.jpg.asset.json";
import { christmasTreeOptionLabel } from "@/lib/christmas-tree-options";
import { christmasTreeReviewReference } from "@/lib/christmas-tree-review-reference";


function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 ${className ?? ""}`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`h-3 w-3 ${i < Math.round(value) ? "fill-star text-star" : "text-muted-foreground/30"}`}
        />
      ))}
    </span>
  );
}

function TicketIcon({ className }: { className?: string }) {
  return <img src={ticketImg} alt="" aria-hidden className={`object-contain ${className ?? ""}`} />;
}

function useCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return `00:${mm}:${ss}`;
}


/** Linha "![texto](url)" da descrição vira imagem entre os blocos de texto. */
function descriptionImage(line: string) {
  const match = line.match(/^!\[([^\]]*)\]\((\S+)\)$/);
  return match ? { alt: match[1] ?? "", src: match[2]! } : null;
}
/** Dentro de um kit, o rótulo dispensa o prefixo do grupo. */
function variationLabel(v: { name: string; group?: string }) {
  return v.group && v.name.startsWith(`${v.group}: `) ? v.name.slice(v.group.length + 2) : v.name;
}
export function ProductPage({ product = getProduct(STORE_ENTRY_PRODUCT_ID) ?? defaultProduct, chooseOptions = false }: { product?: Product; chooseOptions?: boolean }) {
  useEditorPreviewVersion();
  const hydrated = useHydrated();
  const { recommendations } = getStoreSuggestions(product.id);
  const TABS = ["Visão geral", ...(product.creatorVideos.length ? ["Conteúdo de criadores"] : []), ...(product.reviews.length ? ["Opiniões"] : []), "Descrição"];
  const hasMainVideo = product.id === defaultProduct.id;
  const [slide, setSlide] = useState(0);
  const [cartOpen, setCartOpen] = useState(false);
  const [protectionOpen, setProtectionOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(chooseOptions);
  const [sheetQty, setSheetQty] = useState(1);
  const [sheetMode, setSheetMode] = useState<"cart" | "buy">("cart");
  const [variation, setVariation] = useState(0);
  /** Cor escolhida para cada unidade do kit; null enquanto o cliente não escolheu. */
  const [unitPicks, setUnitPicks] = useState<(string | null)[]>(() => emptyUnitPicks(product.variations[0]));
  const [extraSel, setExtraSel] = useState<Record<string, number>>({});
  const extraLabel = (product.optionGroups ?? []).map((g) => g.values[extraSel[g.name] ?? 0]).filter(Boolean).join(", ");
  const extraCode = (product.optionGroups ?? []).reduce((acc, g) => acc * 100 + (extraSel[g.name] ?? 0), 0);
  const [descExpanded, setDescExpanded] = useState(false);
  const [reviewsExpanded, setReviewsExpanded] = useState(false);
  const [reviewVideoOpen, setReviewVideoOpen] = useState<string | null>(null);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState(TABS[0]);
  const [showTop, setShowTop] = useState(false);
  const [videoOpen, setVideoOpen] = useState<number | null>(null);
  const [photoOpen, setPhotoOpen] = useState<string | null>(null);
  const [photoImages, setPhotoImages] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [infoOpen, setInfoOpen] = useState<string | null>(null);
  const [shareFeedback, setShareFeedback] = useState("");
  const [claimedOffers, setClaimedOffers] = useState<string[]>([]);
  const photoTouch = useRef<number | null>(null);
  const [added, setAdded] = useState(false);
  const [busy, setBusy] = useState(false);
  const {
    cartItems: items,
    cartCount: count,
    addItem,
    removeItem,
    setQuantity,
    startDirectPurchase,
    endDirectPurchase,
  } = useCart();
  const subtotal = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const navigate = useNavigate();
  const location = useLocation();
  const backDestination = previousProductDestination(location.search);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const galleryRef = useRef<HTMLDivElement | null>(null);
  /** Gestos que arrastaram a galeria não podem abrir a foto em tela cheia. */
  const galleryGesture = useRef<{ x: number; y: number; scrollLeft: number; moved: boolean } | null>(null);
  const addedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timer = useCountdown(10 * 60);
  useDialogFocus(sheetOpen || shareOpen || cartOpen || protectionOpen || videoOpen !== null || photoOpen !== null || reviewVideoOpen !== null);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /** Fecha qualquer janela aberta com a tecla Esc / botão voltar do teclado. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setSheetOpen(false);
      setCartOpen(false);
      setShareOpen(false);
      setProtectionOpen(false);
      setVideoOpen(null);
      setPhotoOpen(null);
      setReviewVideoOpen(null);
      setInfoOpen(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    return () => {
      if (addedTimer.current) clearTimeout(addedTimer.current);
    };
  }, []);


  const visibleReviews = useMemo(
    () => (reviewsExpanded ? product.reviews : product.reviews.slice(0, 5)),
    [reviewsExpanded, product],
  );

  const scrollTo = (tab: string) => {
    setActiveTab(tab);
    if (tab === "Visão geral") { window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    sectionRefs.current[tab]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const selectedColor = product.variations[variation] ?? product.variations[0];
  /** Kits (ex.: 1, 2 ou 3 unidades) viram uma primeira escolha; as cores listadas são só as daquele kit. */
  const variationGroups = [...new Set(product.variations.flatMap((v) => (v.group ? [v.group] : [])))];
  // Opções podem ter preço próprio (ex.: 9000 x 12000 BTUs); sem preço, vale o do produto.
  const unitPrice = selectedColor?.price ?? product.price;
  const unitOriginal = selectedColor?.originalPrice ?? product.originalPrice;
  const unitDiscount = selectedColor?.price != null && unitOriginal > 0 ? Math.round((1 - unitPrice / unitOriginal) * 100) : product.discountPercent;
  const perUnit = (selectedColor?.units?.length ?? 0) > 0;
  const unitOptions = perUnit ? unitChoices(product.variations) : [];
  const picksComplete = !perUnit || resolveUnitVariation(product.variations, selectedColor?.group, unitPicks) === variation;
  const unitLabel = product.unitLabel ?? "Unidade";
  /** Só mostra as cores quando todas foram escolhidas; antes disso, só o kit. */
  const selectedName = picksComplete ? selectedColor?.name ?? "" : `${selectedColor?.group ?? ""} · escolha ${unitPicks.length > 1 ? "as cores" : "a cor"}`;
  const galleryImages =
    selectedColor?.images && selectedColor.images.length > 0
      ? selectedColor.images
      : product.images;
  const moveGallery = (direction: number) => {
    const next = Math.max(0, Math.min(galleryImages.length + (hasMainVideo ? 1 : 0) - 1, slide + direction));
    galleryRef.current?.scrollTo({ left: next * galleryRef.current.clientWidth, behavior: "smooth" });
  };
  const openPhoto = (src: string, images: string[]) => { setPhotoImages(images); setPhotoOpen(src); };
  /** Foto hoje visível na galeria, pulando o slide do vídeo. */
  const currentGalleryPhoto = () => {
    const photoIndex = Math.max(0, Math.min(galleryImages.length - 1, slide - (hasMainVideo ? 1 : 0)));
    return galleryImages[photoIndex] ?? galleryImages[0] ?? "";
  };
  const movePhoto = (direction: number) => {
    if (!photoOpen || !photoImages.length) return;
    const index = photoImages.indexOf(photoOpen);
    setPhotoOpen(photoImages[(index + direction + photoImages.length) % photoImages.length] ?? photoOpen);
  };

  /** Troca de cor: galeria volta para a primeira foto da cor escolhida. */
  const selectColor = (i: number) => {
    setVariation(i);
    setSlide(0);
    galleryRef.current?.scrollTo({ left: 0, behavior: "smooth" });
    void import("@/lib/analytics").then((m) => m.logStoreEvent("SelectColor"));
  };

  /** Troca de kit: os seletores recomeçam vazios, um por unidade, sem herdar cores do kit anterior. */
  const selectGroup = (group: string) => {
    if (group === selectedColor?.group) return;
    const first = product.variations.findIndex((v) => v.group === group);
    selectColor(first);
    setUnitPicks(emptyUnitPicks(product.variations[first]));
  };

  /** Cor de uma unidade: com todas escolhidas, vale a variação do catálogo com essa composição. */
  const pickUnit = (unit: number, name: string) => {
    const next = unitPicks.map((pick, i) => (i === unit ? name : pick));
    setUnitPicks(next);
    const match = resolveUnitVariation(product.variations, selectedColor?.group, next);
    if (match >= 0) selectColor(match);
  };

  const colorItem = () => ({
    id: `${product.id}-${product.optionGroups?.length ? variation * 100 ** product.optionGroups.length + extraCode : variation}`,
    title: `${product.title} — ${selectedColor?.name ?? ""}${extraLabel ? `, ${extraLabel}` : ""}`,
    image: galleryImages[0] ?? product.images[0] ?? "",
    price: unitPrice,
    originalPrice: unitOriginal,
  });

  const addCurrent = (qty = 1) => {
    endDirectPurchase();
    const item = colorItem();
    addItem(item, qty);
    trackAddToCart({ id: item.id, title: item.title, price: unitPrice, quantity: qty });
    setAdded(true);
    if (addedTimer.current) clearTimeout(addedTimer.current);
    addedTimer.current = setTimeout(() => setAdded(false), 3200);
  };

  const buyNow = async (qty = 1) => {
    if (busy) return;
    setBusy(true);
    const item = colorItem();
    startDirectPurchase(item, qty);
    // A slow/blocked tracking request must never trap a buyer on the offer.
    void trackInitiateCheckout([
      { id: item.id, title: item.title, price: unitPrice, quantity: qty },
    ]).catch(() => {});
    try {
      await navigate({ to: "/checkout", search: (prev) => prev });
    } catch {
      window.location.assign(`/checkout${window.location.search}`);
    } finally {
      setBusy(false);
    }
  };


  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto max-w-md bg-background pb-24 shadow-sm">
        {/* Header */}
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-2">
          <Button asChild variant="ghost" size="icon"><Link aria-label="Voltar" to={backDestination.to} search={backDestination.search} replace>
            <ChevronRight className="h-5 w-5 rotate-180" />
          </Link></Button>
          <Button asChild variant="ghost" className="flex h-9 min-w-0 flex-1 justify-start gap-2 rounded-full bg-muted px-3 text-left"><Link to="/loja" search={catalogSearch} aria-label="Pesquisar produtos">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-xs text-muted-foreground">{product.title}</span>
          </Link></Button>
          <button aria-label="Compartilhar" className="p-1" onClick={() => setShareOpen(true)}>
            <Share2 className="h-5 w-5" />
          </button>
          <Link to="/carrinho" aria-label="Carrinho" className="relative p-1">
            <ShoppingCart className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-brand-foreground">
                {count}
              </span>
            )}
          </Link>
          <button aria-label="Mais opções" className="p-1" onClick={() => setShareOpen(true)}>
            <MoreHorizontal className="h-5 w-5" />
          </button>
        </header>

        {/* Gallery */}
        <div className="relative bg-background">
          <div
            ref={galleryRef}
            className="no-scrollbar flex h-[min(100vw,448px,52svh)] snap-x snap-mandatory overflow-x-auto overflow-y-hidden"
            onScroll={(e) => {
              const el = e.currentTarget;
              setSlide(Math.round(el.scrollLeft / el.clientWidth));
            }}
            onPointerDownCapture={(e) => {
              galleryGesture.current = { x: e.clientX, y: e.clientY, scrollLeft: galleryRef.current?.scrollLeft ?? 0, moved: false };
            }}
            onPointerMoveCapture={(e) => {
              const g = galleryGesture.current;
              if (!g || g.moved) return;
              const scrolled = Math.abs((galleryRef.current?.scrollLeft ?? 0) - g.scrollLeft);
              if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10 || scrolled > 4) g.moved = true;
            }}
            onPointerUpCapture={(e) => {
              const g = galleryGesture.current;
              if (g && Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) g.moved = true;
            }}
            onPointerCancelCapture={() => {
              const g = galleryGesture.current;
              if (g) g.moved = true;
            }}
            onClickCapture={(e) => {
              const g = galleryGesture.current;
              galleryGesture.current = null;
              if (g?.moved) {
                e.preventDefault();
                e.stopPropagation();
              }
            }}
          >
            {hasMainVideo && <button
              className="relative h-full w-full shrink-0 snap-center"
              onClick={(e) => {
                const v = e.currentTarget.querySelector("video");
                if (!v) return;
                if (v.paused) { v.muted = false; void v.play().catch(() => { setInfoOpen("Vídeo indisponível"); }); }
                else v.pause();
              }}
              aria-label="Reproduzir ou pausar vídeo do produto"
            >
              <video
                src={mainVideo.url}
                poster={mainVideoCover.url}
                muted
                loop
                playsInline
                preload="none"
                className="h-full w-full object-cover"
              />
              <span className="absolute bottom-3 left-3 flex items-center gap-1 rounded-full bg-foreground/60 px-2 py-0.5 text-[10px] font-medium text-background">
                <Play className="h-3 w-3 fill-current" /> Toque para reproduzir
              </span>
            </button>}
            {galleryImages.map((src, i) => (
              <div key={src} className="h-full w-full shrink-0 snap-center">
                <img
                  src={src}
                  alt={`${product.title} — ${selectedColor?.name ?? ""}`}
                  data-editor-field="product-image" data-editor-product={product.id} data-editor-label="foto do produto"
                  className="h-full w-full object-contain"
                  width={1024}
                  height={1024}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                  referrerPolicy="no-referrer"
                  {...(i === 0 ? { fetchPriority: "high" as const } : {})}
                />
              </div>
            ))}
          </div>
          <Button variant="ghost" size="icon" aria-label="Ampliar foto" onClick={() => openPhoto(currentGalleryPhoto(), galleryImages)} className="absolute right-2 top-2 rounded-full bg-background/80"><Search className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label="Foto anterior" disabled={slide === 0} onClick={() => moveGallery(-1)} className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80"><ChevronLeft /></Button>
          <Button variant="ghost" size="icon" aria-label="Próxima foto" disabled={slide === galleryImages.length + (hasMainVideo ? 1 : 0) - 1} onClick={() => moveGallery(1)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-background/80"><ChevronRight /></Button>
          <span className="absolute bottom-3 right-3 rounded-full bg-foreground/60 px-2 py-0.5 text-[11px] text-background">
            {slide + 1}/{galleryImages.length + (hasMainVideo ? 1 : 0)}
          </span>
        </div>

        {/* Price banner */}
        <div className="reference-price-band relative aspect-[1774/308] w-full overflow-hidden">
          <img
            src={referencePriceBand.url}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full"
          />
          <Button variant="ghost" aria-label="Oficial · 100% autêntico · Devoluções gratuitas" onClick={() => setProtectionOpen(true)} className="absolute inset-0 h-full w-full rounded-none hover:bg-transparent" />
          <div className="pointer-events-none absolute inset-0">
            {unitDiscount > 0 && <span className="absolute left-[2.8%] top-[23%] flex h-[33%] w-[12.8%] items-center justify-center text-[12px] font-extrabold leading-none text-deal-badge-foreground">-{unitDiscount}%</span>}
            <span data-editor-field="product-price" data-editor-product={product.id} data-editor-label="preço" className="absolute left-[22%] top-[23%] flex h-[33%] items-center gap-1 whitespace-nowrap text-[18px] font-bold leading-none text-deal-foreground">{currency(unitPrice)}<Ticket className="h-5 w-5" /></span>
            {unitOriginal > unitPrice && <span className="absolute left-[3.6%] top-[69%] text-[11px] leading-none text-deal-muted line-through">{currency(unitOriginal)}</span>}
          </div>
        </div>

        {/* Coupons strip */}
        <div className="@container no-scrollbar flex items-center gap-2 overflow-x-auto px-3 py-1.5">
          <span className="flex shrink-0 items-center gap-1.5 rounded-[3px] bg-coupon-bg px-2 py-0.5">
            <TicketIcon className="h-[2.8cqw] w-[2.8cqw] shrink-0" />
            <span className="whitespace-nowrap text-[3cqw] font-medium text-coupon-fg">
              {product.couponText}
            </span>
          </span>
          {product.bonusText && (
            <span className="flex shrink-0 items-center gap-1 rounded-[3px] bg-coupon-bg px-2 py-0.5">
              <span className="whitespace-nowrap text-[3cqw] font-medium text-coupon-fg">
                {product.bonusText} ›
              </span>
            </span>
          )}
        </div>


        {/* Title */}
        <section className="px-4 pb-2">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-[15px] font-bold leading-snug" data-editor-field="product-title" data-editor-product={product.id} data-editor-label="título do produto">
              <OfficialTags />
              {product.title}
            </h1>
            <button aria-label={saved ? "Remover dos salvos" : "Salvar"} aria-pressed={saved} onClick={() => setSaved((value) => !value)} className="shrink-0 p-1">
              <Bookmark className={`h-5 w-5 ${saved ? "fill-brand text-brand" : ""}`} />
            </button>
          </div>
          {product.ratingCount > 0 && <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-muted-foreground">
            <Star className="h-3.5 w-3.5 fill-star text-star" />
            <span className="text-foreground">{product.id === "ref-20457" ? "4,9/5" : product.rating.toFixed(1)}</span>
            <span className="text-brand">({product.id === "ref-20457" ? `${christmasTreeReviewReference.count.toLocaleString("pt-BR")} avaliações` : `${product.ratingCount}${product.reviewsOrigin && Number(product.reviewsWithMedia) > 0 ? " com fotos" : ""}`})</span>
            {product.reviewsOrigin && product.id !== "ref-20457" && <span>· {product.reviewsTotal} avaliações no total</span>}
            <span>{product.soldCount} vendidos</span>
            <span>{product.reviewsOrigin ? "Dados da loja de referência" : "Avaliações do produto. Lar Achadinhos"}</span>
          </p>}

        </section>

        <div className="h-px bg-border" />

        {/* Shipping */}
        <section className="px-4 py-3">
          <div className="flex items-center gap-2 text-xs">
            <img src={truckTeal} alt="" className="h-4 w-5 shrink-0 object-contain" />
            <span className="rounded bg-mint px-1.5 py-0.5 text-[11px] font-bold text-mint-foreground">
              Frete grátis
            </span>
            <span>Receba até {product.deliveryDate}</span>
          </div>
          <p className="ml-6 mt-1 text-[11px] text-muted-foreground line-through">
            Taxa de envio: {currency(product.shippingFee)}
          </p>
        </section>

        <div className="mx-4 h-px bg-border" />

        <button
          className="flex w-full items-center gap-2 px-4 py-3 text-left text-xs"
          onClick={() => setProtectionOpen(true)}
        >
          <Shield className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">Devoluções gratuitas em 30 dias • Cancelamento fácil</span>
        </button>

        {/* Variações (cor) */}
        <button
          data-testid="open-colors"
          className="flex w-full items-center gap-3 px-4 pb-2 pt-1 text-left"
          onClick={() => {
            setSheetMode("cart");
            setSheetOpen(true);
          }}
        >
          <span className="grid h-4 w-4 shrink-0 grid-cols-2 gap-0.5 opacity-60">
            {Array.from({ length: 4 }).map((_, i) => (
              <span key={i} className="rounded-[1px] bg-foreground" />
            ))}
          </span>
          <img
            src={selectedColor?.image}
            alt={selectedName}
            className="h-10 w-10 shrink-0 rounded-lg bg-muted object-cover"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{selectedName}{extraLabel ? `, ${extraLabel}` : ""}</span>
            <span className="block text-xs text-muted-foreground">
              {product.variations.length === 1 ? "Modelo disponível" : `${product.variations.length} opções disponíveis`}
            </span>
          </span>
          <ChevronRight className="ml-auto h-5 w-5 shrink-0 text-muted-foreground" />
        </button>

        <div className="mx-4 h-px bg-border" />

        {/* Proteção do cliente */}
        <section className="px-4 py-3">
          <button
            className="flex w-full items-center gap-1.5 text-left"
            onClick={() => setProtectionOpen(true)}
          >
            <Shield className="h-4 w-4 shrink-0 text-star" />
            <span className="text-sm font-bold text-star">Proteção do cliente</span>
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </button>
          <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px] text-muted-foreground">
            {[
              "Devolução gratuita",
              "Reembolso se algo der errado",
              "Pagamento 100% seguro",
              "Se o seu pedido não for enviado no prazo",
            ].map((t) => (
              <li key={t} className="flex gap-1">
                <span className="text-star">✓</span>
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </section>

        <div className="h-px bg-border" />

        {/* Ofertas */}
        {product.offers.length > 0 && (
        <section
          className="px-4 py-3"
          ref={(el) => {
            sectionRefs.current["Visão geral"] = el;
          }}
        >
          <button onClick={() => setProtectionOpen(true)} className="flex w-full items-center text-left">
            <h2 className="text-sm font-bold">Ofertas</h2>
            <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" />
          </button>
          <div className="no-scrollbar mt-2 flex gap-2 overflow-x-auto">
            {product.offers.map((offer) => (
              <div
                key={offer.title}
                className={`flex w-[74%] shrink-0 items-center justify-between gap-2 rounded-lg p-3 ${
                  offer.tone === "mint" ? "bg-mint/60" : "bg-brand-soft"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-[13px] font-bold">{offer.title}</p>
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {offer.description}
                  </p>
                </div>
                <button onClick={() => setClaimedOffers((current) => [...current, offer.title])} disabled={claimedOffers.includes(offer.title)} className="shrink-0 rounded-full border border-brand px-3 py-1 text-[11px] font-bold text-brand">
                  {claimedOffers.includes(offer.title) ? "Aplicado" : "Usar"}
                </button>
              </div>
            ))}
          </div>
        </section>
        )}

        {/* Tabs */}
        <nav className="no-scrollbar sticky top-[53px] z-20 flex gap-5 overflow-x-auto border-b border-border bg-background px-4 pt-2">
          {TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => scrollTo(tab)}
              className={`shrink-0 whitespace-nowrap pb-2 text-[13px] ${
                activeTab === tab
                  ? "border-b-2 border-foreground font-bold text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </nav>

        {product.creatorVideos.length > 0 && (
          <>
            <section
              className="px-4 py-4"
              ref={(el) => {
                sectionRefs.current["Conteúdo de criadores"] = el;
              }}
            >
              <div className="flex items-start gap-2">
                <Video className="mt-0.5 h-4 w-4 shrink-0" />
                <h2 className="max-w-[45%] text-base font-bold leading-snug">Conteúdo de criadores</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">{product.creatorVideos.every((v) => v.source === "manufacturer") ? "Vídeo do fabricante" : product.creatorVideos.every((v) => v.source === "product") ? "Detalhes do produto" : "Vídeos de quem testou"}</p>
              </div>
              <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
                {product.creatorVideos.map((c, i) => (
                  <button
                    key={`${c.name}-${i}`}
                    aria-label={`Assistir vídeo de ${c.name}`}
                    data-testid={`video-${i}`}
                    className="relative h-52 w-[130px] shrink-0 overflow-hidden rounded-lg bg-foreground"
                    onClick={() => setVideoOpen(i + 1)}
                  >
                    <img src={c.thumb} alt={c.name} loading="lazy" className="h-full w-full object-cover opacity-90" />
                    <span className="absolute inset-0 grid place-items-center"><Play className="h-8 w-8 fill-background/80 text-background/80" /></span>
                    <span className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-foreground/80 to-transparent p-2 text-left">
                      <img src={c.avatar} alt={c.name} loading="lazy" className="h-5 w-5 shrink-0 rounded-full object-cover" />
                      <span className="min-w-0 truncate text-[10px] font-medium text-background">{c.name}</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>
            <div className="h-px bg-border" />
          </>
        )}

        {/* Opiniões */}
        {product.reviews.length > 0 && <section
          className="px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Opiniões"] = el;
          }}
        >
          <h2 className="text-base font-bold">Avaliações dos clientes ({product.id === "ref-20457" ? christmasTreeReviewReference.count.toLocaleString("pt-BR") : product.reviewsTotal})</h2>
          {product.reviewsOrigin && <p className="mt-1 text-xs text-muted-foreground">{product.id === "ref-20457" ? "Avaliações publicadas na loja de referência" : product.reviewsOrigin}</p>}
          {product.reviewsOrigin && Number(product.reviewsWithMedia) > 0 && <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground"><Camera className="size-3.5" /> {product.reviewsWithMedia} avaliações com fotos nesta amostra</p>}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-xl font-bold">
              {product.id === "ref-20457" ? christmasTreeReviewReference.rating.toLocaleString("pt-BR") : product.reviewsAverage.toFixed(1)}
              <span className="text-xs font-normal text-muted-foreground">/5</span>
            </span>
            <Stars value={product.id === "ref-20457" ? christmasTreeReviewReference.rating : product.reviewsAverage} />
            {product.reviewsSourceStoreTotal && <span className="text-xs text-muted-foreground">{product.reviewsSourceStoreTotal >= 1000 ? `${Math.floor(product.reviewsSourceStoreTotal / 1000)} mil` : product.reviewsSourceStoreTotal} avaliações na loja</span>}
          </div>

          <ul className="mt-4 space-y-5">
            {visibleReviews.map((r, idx) => (
              <li key={`${r.name}-${idx}`} className="border-b border-border pb-5 last:border-0">
                <div className="flex items-center gap-2">
                  {r.avatar ? (
                    <img
                      src={r.avatar}
                      alt={r.name}
                      loading="lazy"
                      className="h-8 w-8 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-bold text-background"
                      style={{ backgroundColor: r.avatarColor }}
                    >
                      {product.id === "ref-20457" ? <UserRound className="size-4" aria-hidden /> : r.name[0]?.toUpperCase()}
                    </span>
                  )}
                  <p className="truncate text-[13px] font-semibold">{r.name}</p>
                </div>
                <Stars value={r.stars} className="mt-1.5" />
                {r.date && <p className="mt-0.5 text-[11px] text-review-date">{r.date}</p>}
                {r.attributes?.map((a) => {
                  const sep = a.indexOf(":");
                  return (
                    <p key={a} className="mt-1 text-[12px]">
                      <span className="text-muted-foreground">{a.slice(0, sep + 1)}</span>
                      {a.slice(sep + 1)}
                    </p>
                  );
                })}
                <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed">{r.text}</p>
                {(r.photos.length > 0 || r.video) && (
                  <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto">
                    {r.video && (
                      <button
                        onClick={() => { if (r.video) setReviewVideoOpen(r.video); }}
                        aria-label={`Vídeo da avaliação de ${r.name}`}
                        className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-muted"
                      >
                        <img
                          src={r.video}
                          {...(r.videoPoster ? { src: r.videoPoster } : {})}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute inset-0 grid place-items-center">
                          <Play className="h-6 w-6 fill-background/80 text-background/80" />
                        </span>
                      </button>
                    )}
                    {r.photos.map((p, i) => (
                      <button
                        key={i}
                        onClick={() => openPhoto(p, r.photos)}
                        aria-label={`Foto ${i + 1} da avaliação de ${r.name}`}
                        className="h-24 w-24 shrink-0 overflow-hidden rounded-md"
                      >
                        <img
                          src={p}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full bg-muted object-cover"
                        />
                      </button>
                    ))}
                  </div>
                )}
                {r.sellerReply && (
                  <div className="mt-2 rounded-md bg-muted p-3">
                    <p className="text-[12px] font-bold">Resposta Do Vendedor:</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                      {r.sellerReply}
                    </p>
                  </div>
                )}
                {r.likes && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {r.likes}
                  </p>
                )}
              </li>
            ))}
          </ul>
          {product.reviews.length > 5 && (
            <button
              className="mt-4 w-full rounded-full border border-border py-2 text-[13px] font-semibold"
              onClick={() => setReviewsExpanded((value) => !value)}
            >
              {reviewsExpanded ? "Ver menos avaliações" : `Ver todas as ${product.reviews.length} avaliações${Number(product.reviewsWithMedia) > 0 ? " com imagens e vídeos" : ""}`}
            </button>
          )}
        </section>}

        {/* Avaliações da loja */}
        <section className="px-4 pb-4">
          {product.store?.storeReviews && <button onClick={() => scrollTo("Opiniões")} className="flex w-full items-center text-left">
            <div>
              <h2 className="text-[15px] font-bold">
                Avaliações da loja ({product.store.storeReviews})
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Resumo e classificação dos clientes
              </p>
            </div>
            <ChevronRight className="ml-auto h-4 w-4 shrink-0 text-muted-foreground" />
          </button>}
          {(Number(product.reviewsWithMedia || 0) > 0 || (product.reviewsBreakdown?.length || 0) > 0) && <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-muted px-3 py-1.5 text-[11px] font-semibold">
              <Camera className="h-3.5 w-3.5 text-muted-foreground" />
              Inclui imagens ou vídeos ({product.reviewsWithMedia})
            </span>
            {!product.reviewsOrigin && <span
              className="flex shrink-0 cursor-default items-center gap-1.5 rounded-md bg-muted px-3 py-1.5 text-[11px] font-semibold"
              aria-disabled="true"
            >
              <Star className="h-3.5 w-3.5 fill-star text-star" />
              Avaliações sem imagem e vídeo (12,4 mil)
            </span>}
            {product.reviewsBreakdown.map((row) => (
              <span
                key={row.stars}
                className="flex shrink-0 items-center gap-1 rounded-md border border-border px-3 py-1.5 text-[11px]"
              >
                <Star className="h-3 w-3 fill-star text-star" />
                {row.stars}
                <span className="text-muted-foreground">({row.count})</span>
              </span>
            ))}
          </div>}

          {/* Store card */}
          <div className="mt-3 overflow-hidden rounded-[20px] bg-card shadow-sm">
            <Button variant="ghost" onClick={() => setProtectionOpen(true)} className="store-header-background flex h-auto w-full justify-between gap-2 rounded-none px-3 py-2 text-store-header-foreground hover:opacity-90">
              <span className="flex shrink-0 items-center gap-1 text-sm font-bold"><ShoppingBag className="size-4" /> Oficial</span>
              <span className="flex items-center text-right text-[11px] font-medium">Devoluções gratuitas · Frete grátis<ChevronRight className="size-3 shrink-0" /></span>
            </Button>
            <div className="flex items-center gap-3 px-3 py-4">
              <StoreLogo className="size-14" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-bold leading-tight">{product.store.name}</p>
                <p className="mt-[3px] flex items-center gap-1.5 text-xs text-muted-foreground">
                  <img src={tagEstrela} alt="" className="h-[15px] w-auto max-w-[70px]" />
                  {product.store.soldCount ? `${product.store.soldCount} vendido(s)` : "Loja"}
                </p>
              </div>
              <Button onClick={() => void navigate({ to: "/loja", search: catalogSearch })} className="h-10 shrink-0 whitespace-nowrap rounded-full bg-brand px-5 text-sm font-bold text-brand-foreground">
                Visitar
              </Button>
            </div>
            {(product.store.responseRate || product.store.onTimeRate) && <div className="mx-3 flex flex-wrap gap-x-5 gap-y-1 border-t border-border py-3 text-xs text-muted-foreground">
              {product.store.responseRate && <span><strong className="font-bold text-foreground">{product.store.responseRate}</strong> responde em 24h</span>}
              {product.store.onTimeRate && <span><strong className="font-bold text-foreground">{product.store.onTimeRate}</strong> envios pontuais</span>}
            </div>}
            {product.reviewsOrigin && product.store.soldCount && <p className="px-3 pb-2 text-[10px] text-muted-foreground">Indicadores da loja de referência</p>}
          </div>
        </section>

        <div className="h-2 bg-muted" />

        {/* Descrição */}
        <section
          className="px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Descrição"] = el;
          }}
        >
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <span className="h-4 w-1 rounded-full bg-brand" />
            Descrição
          </h2>
          <div className="relative mt-3 rounded-xl bg-muted/70 p-4">
            <div
              data-editor-field="product-description" data-editor-product={product.id} data-editor-label="descrição do produto"
              className={`space-y-3 text-[13px] leading-relaxed ${descExpanded ? "" : "max-h-44 overflow-hidden"}`}
            >
              {product.description.map((p, i) => p.startsWith("## ") ? (
                <h3 key={i} className="pt-1 text-sm font-bold">{p.slice(3)}</h3>
              ) : descriptionImage(p) ? (
                <img key={i} src={descriptionImage(p)!.src} alt={descriptionImage(p)!.alt} loading="lazy" decoding="async" className="h-auto w-full rounded-lg border border-border bg-background" />
              ) : p.startsWith("• ") ? (
                <p key={i} className="flex gap-2 pl-1"><span aria-hidden>•</span><span>{p.slice(2)}</span></p>
              ) : (
                <p key={i}>{p}</p>
              ))}
              {product.descriptionImages && product.descriptionImages.length > 0 && (
                <div className="space-y-3 pt-1">
                  {product.descriptionImages.map((image, index) => (
                    <img
                      key={image}
                      src={image}
                      alt={`${product.shortName ?? product.title} — detalhe ${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className="h-auto w-full rounded-lg border border-border bg-background"
                    />
                  ))}
                </div>
              )}
            </div>
            {!descExpanded && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 rounded-b-xl bg-gradient-to-t from-muted/95 to-transparent" />
            )}
          </div>
          <button
            className="mx-auto mt-2 flex items-center gap-1 text-[13px] font-medium"
            onClick={() => setDescExpanded((v) => !v)}
          >
            {descExpanded ? "Ver menos" : "Ver mais"}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${descExpanded ? "rotate-180" : ""}`}
            />
          </button>

          {[
            { id: "specs", label: "Especificações Técnicas" },
            { id: "differentials", label: "Diferenciais" },
            { id: "warranty", label: "Garantia" },
          ].filter((sec) => sec.id === "specs" ? product.specs.length > 0 : sec.id === "differentials" ? product.differentials.length > 0 : product.warranty.length > 0).map((sec) => (
            <div key={sec.id} className="mt-3 border-t border-border">
              <button
                className="flex w-full items-center justify-between py-3 text-[15px] font-bold"
                onClick={() => setOpenSection(openSection === sec.id ? null : sec.id)}
              >
                {sec.label}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSection === sec.id ? "rotate-180" : ""}`}
                />
              </button>
              {openSection === sec.id && (
                <div className="pb-3 text-[13px] text-muted-foreground">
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
                    <ul className="space-y-1">
                      {product.warranty.map((w) => (
                        <li key={w} className="text-foreground">
                          {w}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>

        <div className="h-2 bg-muted" />

        {/* Recomendações */}
        {recommendations.length > 0 && <section
          aria-label="Você também pode gostar"
          className="px-4 py-4"
          ref={(el) => {
            sectionRefs.current["Recomendações"] = el;
          }}
        >
          <h2 className="flex items-center gap-2 text-[15px] font-bold">
            <span className="h-4 w-1 rounded-full bg-brand" />
            Você também pode gostar
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {recommendations.map((item) => (
              <RecommendationCard key={item.id} item={item} currentProductId={product.id} onChoose={() => { void navigate({ to: "/produto", search: (prev) => ({ ...nextProductSearch(prev, product.id, item.id), add: "1" }) }); }} />
            ))}
          </div>
        </section>}

        {/* Footer */}
        <footer className="border-t border-border px-6 py-6 text-center">
          <p className="text-[13px] font-bold">Políticas e Privacidade</p>
          <Button variant="link" className="mt-1 text-[13px] font-medium text-brand underline" onClick={() => setInfoOpen("Política de Privacidade")}>Política de Privacidade</Button>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            Seus dados são tratados conforme a legislação vigente e usados apenas para processar
            pedidos e atendimento.
          </p>
        </footer>

        {/* Sticky bottom bar */}
        <div className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-md -translate-x-1/2 items-center gap-2 border-t border-border bg-background px-3 py-2">
          <Button asChild variant="ghost" className="h-auto flex-col gap-0.5 px-1 text-[10px]"><Link to="/loja" search={catalogSearch}>
            <Store className="h-5 w-5" />
            Loja
          </Link></Button>
          <button onClick={() => setInfoOpen("Atendimento")} className="flex flex-col items-center gap-0.5 px-1 text-[10px]">
            <MessageCircle className="h-5 w-5" />
            Chat
          </button>
          <button
            data-testid="bar-add-to-cart"
            className="h-11 min-w-0 flex-1 rounded-full bg-muted text-[13px] font-bold leading-tight active:scale-[0.98]"
            onClick={() => {
              setSheetMode("cart");
              setSheetOpen(true);
            }}
          >
            Adicionar ao carrinho
          </button>
          <button
            className="h-11 min-w-0 flex-1 rounded-full bg-brand text-[13px] font-bold text-brand-foreground transition active:scale-[0.98] disabled:opacity-70"
            onClick={() => {
              trackClickButton("Comprar agora");
              setSheetMode("buy");
              setSheetOpen(true);
            }}
            disabled={busy || !hydrated}
          >
            {busy ? "Abrindo checkout..." : "Comprar agora"}
            <span className="block text-[10px] font-normal opacity-90">Sem juros</span>
          </button>
        </div>

        {/* Feedback: adicionado ao carrinho */}
        {added && (
          <div className="fixed bottom-24 left-1/2 z-40 w-full max-w-md -translate-x-1/2 px-4">
            <Link
              to="/carrinho"
              className="flex items-center gap-2 rounded-xl bg-toast px-4 py-3 text-[13px] font-semibold text-toast-foreground shadow-lg"
            >
              <Check className="h-4 w-4 shrink-0 text-success" />
              <span className="min-w-0 flex-1">
                Produto adicionado! Clique no carrinho para finalizar sua compra
              </span>
              <ShoppingCart className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        )}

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

      {/* Add-to-cart sheet (variações) */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Fechar"
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setSheetOpen(false)}
          />
          <div role="dialog" aria-modal="true" aria-label="Escolha a opção e a quantidade" className="absolute bottom-0 left-1/2 max-h-[85vh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-2xl bg-background p-4">
            <button
              aria-label="Fechar"
              className="absolute right-3 top-3 p-1"
              onClick={() => setSheetOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex gap-3 pr-8">
              <img
                src={product.variations[variation]?.image ?? product.images[0]}
                alt={product.title}
                loading="lazy"
                decoding="async"
                className="h-20 w-20 shrink-0 rounded-lg bg-muted object-contain"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  {unitDiscount > 0 && <span className="rounded-md bg-brand px-1.5 py-0.5 text-[13px] font-bold text-brand-foreground">
                    -{unitDiscount}%
                  </span>}
                  <span className="text-[13px] text-brand">A partir de</span>
                  <span className="text-xl font-extrabold leading-none text-brand">
                    {currency(unitPrice)}
                  </span>
                </div>
                {unitOriginal > unitPrice && <p className="mt-1 text-[13px] text-muted-foreground line-through">
                  {currency(unitOriginal)}
                </p>}
                {unitDiscount > 0 && <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-brand-soft px-2 py-0.5 text-[11px] font-bold text-brand">
                  <TicketIcon className="h-3 w-3" /> Desconto exclusivo
                </span>}
              </div>
            </div>

            <div className="mt-3 inline-flex items-center overflow-hidden rounded">
              <span className="bg-chart-1 px-2 py-1 text-[11px] font-bold text-background">
                Oferta relâmpago
              </span>
              <span className="bg-chart-1/15 px-2 py-1 text-[11px] font-extrabold text-chart-1">
                {timer}
              </span>
            </div>

            {variationGroups.length > 1 && (
              <div className="mt-4">
                <p className="text-[13px] font-bold">
                  {product.variationGroupLabel ?? "Opção"}: <span className="font-normal text-muted-foreground">{selectedColor?.group}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {variationGroups.map((group) => (
                    <button
                      key={group}
                      data-testid={`variation-group-${group}`}
                      aria-pressed={selectedColor?.group === group}
                      onClick={() => (perUnit ? selectGroup(group) : selectColor(product.variations.findIndex((v) => v.group === group)))}
                      className={`min-w-20 rounded-md border px-4 py-1.5 text-[13px] ${selectedColor?.group === group ? "border-2 border-foreground font-bold" : "border-border"}`}
                    >
                      {group}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {perUnit && unitPicks.map((pick, unit) => (
              <div key={`${selectedColor?.group}-${unit}`} className="mt-4" data-testid={`unit-${unit}`}>
                <p className="text-[13px] font-bold">
                  {unitPicks.length > 1 ? `${unitLabel} ${unit + 1}` : "Cor"}:{" "}
                  <span className={`font-normal ${pick ? "text-muted-foreground" : "text-brand"}`}>{pick ?? "escolha a cor"}</span>
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {unitOptions.map((option, choice) => (
                    <button
                      key={option.name}
                      type="button"
                      data-testid={`unit-${unit}-color-${choice}`}
                      aria-pressed={pick === option.name}
                      onClick={() => pickUnit(unit, option.name)}
                      className={`flex min-w-0 flex-col items-center gap-1 rounded-lg border p-1.5 text-center text-[11px] leading-tight ${pick === option.name ? "border-2 border-brand font-bold text-brand" : "border-border"}`}
                    >
                      {option.image && <img src={option.image} alt="" loading="lazy" decoding="async" className="aspect-square w-full max-w-16 rounded object-cover" />}
                      <span className="min-w-0 break-words">{option.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {!perUnit && <div className="mt-4">
              <p className="text-[13px] font-bold">
                {product.mainOptionLabel ? `${product.mainOptionLabel}:` : product.variations.length === 1 ? "Modelo:" : "Escolha a opção:"}{" "}
                <span className="font-normal text-muted-foreground">{selectedColor ? variationLabel(selectedColor) : ""}</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {product.variations.map((v, i) => v.group !== selectedColor?.group ? null : (
                  <Button variant="ghost"
                    key={v.name}
                    data-testid={`color-${i}`}
                    onClick={() => selectColor(i)}
                    className={`flex h-auto items-center gap-2 whitespace-normal rounded-lg border p-1.5 pr-2 text-left text-[11px] ${
                      variation === i
                        ? "border-2 border-brand font-bold text-brand"
                        : "border-border"
                    }`}
                  >
                    <img
                      src={v.image}
                      alt={v.name}
                      loading="lazy"
                      decoding="async"
                      className="h-10 w-10 rounded object-cover"
                    />
                    <span className="min-w-0 flex-1 leading-tight">{christmasTreeOptionLabel(product.id, variationLabel(v))}</span>
                  </Button>
                ))}
              </div>
            </div>}

            {(product.optionGroups ?? []).map((g) => (
              <div key={g.name} className="mt-4">
                <p className="text-[13px] font-bold">
                  {g.name}: <span className="font-normal text-muted-foreground">{g.values[extraSel[g.name] ?? 0]}</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {g.values.map((val, i) => (
                    <button
                      key={val}
                      onClick={() => setExtraSel((s) => ({ ...s, [g.name]: i }))}
                      className={`min-w-20 rounded-md border px-4 py-1.5 text-[13px] ${(extraSel[g.name] ?? 0) === i ? "border-2 border-foreground font-bold" : "border-border"}`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <div className="mt-4 flex items-center justify-between">
              <span className="text-[13px] font-bold">Quantidade</span>
              <div className="flex items-center gap-3">
                <button
                  aria-label="Diminuir"
                  className="grid h-7 w-7 place-items-center rounded-full bg-muted"
                  onClick={() => setSheetQty((q) => Math.max(1, q - 1))}
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="text-sm">{sheetQty}</span>
                <button
                  aria-label="Aumentar"
                  disabled={sheetQty >= 99}
                  className="grid h-7 w-7 place-items-center rounded-full bg-muted"
                  onClick={() => setSheetQty((q) => Math.min(99, q + 1))}
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <button
              data-testid="sheet-add-to-cart"
              className="mt-5 w-full rounded-full bg-brand py-3 text-sm font-bold text-brand-foreground transition active:scale-[0.99] disabled:opacity-70"
              disabled={busy || !picksComplete}
              onClick={() => {
                if (!picksComplete) return;
                if (sheetMode === "buy") {
                  void buyNow(sheetQty);
                  setSheetOpen(false);
                  setSheetQty(1);
                  return;
                }
                addCurrent(sheetQty);
                setSheetOpen(false);
                setSheetQty(1);
              }}
            >
              {!picksComplete
                ? `Escolha a cor de cada ${unitLabel.toLowerCase()}`
                : sheetMode === "buy"
                ? busy
                  ? "Abrindo checkout..."
                  : "Comprar agora"
                : "Adicionar ao carrinho"}
            </button>
          </div>
        </div>
      )}

      {/* Cart drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50">
          <button
            aria-label="Fechar carrinho"
            className="absolute inset-0 bg-foreground/50"
            onClick={() => setCartOpen(false)}
          />
          <div role="dialog" aria-modal="true" aria-label="Carrinho" className="absolute bottom-0 left-1/2 max-h-[80vh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-2xl bg-background p-4">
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
                          {item.originalPrice > item.price && <span className="text-xs font-normal text-muted-foreground line-through">
                            {currency(item.originalPrice)}
                          </span>}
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

      {/* Creator video overlay */}
      {videoOpen !== null && (
        <div role="dialog" aria-modal="true" aria-label="Vídeo do produto" className="fixed inset-0 z-50 bg-foreground">
          <button
            aria-label="Fechar"
            className="absolute right-4 top-4 z-10 text-background"
            onClick={() => setVideoOpen(null)}
          >
            <X className="h-6 w-6" />
          </button>
          <div className="grid h-full place-items-center p-6 text-center">
            <div className="w-full max-w-xl">
              {product.creatorVideos[videoOpen - 1]?.embedUrl ? (
                <iframe
                  title={product.creatorVideos[videoOpen - 1]?.name}
                  src={`${product.creatorVideos[videoOpen - 1]?.embedUrl}?autoplay=1&rel=0`}
                  className="aspect-video w-full max-w-xl border-0"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : <video
                key={product.creatorVideos[videoOpen - 1]?.video}
                poster={product.creatorVideos[videoOpen - 1]?.thumb}
                autoPlay
                controls
                loop
                muted
                playsInline
                preload="metadata"

                className="mx-auto max-h-[65vh] rounded-xl bg-foreground object-contain"
              >
                {product.creatorVideos[videoOpen - 1]?.video && <source src={product.creatorVideos[videoOpen - 1]?.video} type="video/webm" />}
                <source src={product.creatorVideos[videoOpen - 1]?.videoMp4} type="video/mp4" />
              </video>}
              <p className="mt-3 text-sm font-semibold text-background">
                {product.creatorVideos[videoOpen - 1]?.name}
              </p>
              <p className="text-[11px] text-background/60">{product.creatorVideos[videoOpen - 1]?.source === "manufacturer" ? "Fabricante" : product.creatorVideos[videoOpen - 1]?.source === "product" ? "Vídeo do produto" : "Criador"}</p>
              <button
                className="mt-4 rounded-full bg-brand px-8 py-2.5 text-sm font-bold text-brand-foreground"
                onClick={() => {
                  setVideoOpen(null);
                  setSheetMode("buy");
                  setSheetOpen(true);
                }}
              >
                Comprar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen photo */}
      {photoOpen && (
        <div
          role="dialog" aria-modal="true" aria-label="Imagem ampliada"
          className="fixed inset-0 z-50 bg-foreground"
          onClick={() => setPhotoOpen(null)}
        >
          <button
            aria-label="Fechar"
            className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-background/20 text-background backdrop-blur"
            onClick={(e) => {
              e.stopPropagation();
              setPhotoOpen(null);
            }}
          >
            <X className="h-6 w-6" />
          </button>
          <div className="grid h-full place-items-center p-4">
            <img
              src={photoOpen}
              alt="Imagem do produto em tela cheia"
              className="max-h-full w-full object-contain"
              onClick={(e) => e.stopPropagation()}
              onTouchStart={(event) => { photoTouch.current = event.touches[0]?.clientX ?? null; }}
              onTouchEnd={(event) => { const end = event.changedTouches[0]?.clientX; if (photoTouch.current !== null && end !== undefined && Math.abs(end - photoTouch.current) > 40) movePhoto(end < photoTouch.current ? 1 : -1); photoTouch.current = null; }}
            />
          </div>
          {photoImages.length > 1 && <>
            <Button variant="ghost" size="icon" aria-label="Imagem ampliada anterior" className="absolute left-2 top-1/2 bg-background/80" onClick={(event) => { event.stopPropagation(); movePhoto(-1); }}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon" aria-label="Próxima imagem ampliada" className="absolute right-2 top-1/2 bg-background/80" onClick={(event) => { event.stopPropagation(); movePhoto(1); }}><ChevronRight /></Button>
          </>}
        </div>
      )}

      {/* Fullscreen review video */}
      {reviewVideoOpen && (
        <div
          role="dialog" aria-modal="true" aria-label="Vídeo da avaliação"
          className="fixed inset-0 z-50 bg-foreground"
          onClick={() => setReviewVideoOpen(null)}
        >
          <button
            aria-label="Fechar"
            className="absolute right-3 top-3 z-10 grid h-11 w-11 place-items-center rounded-full bg-background/20 text-background backdrop-blur"
            onClick={(e) => {
              e.stopPropagation();
              setReviewVideoOpen(null);
            }}
          >
            <X className="h-6 w-6" />
          </button>
          <div className="grid h-full place-items-center p-4">
            <video
              src={reviewVideoOpen}
              controls
              autoPlay
              playsInline
              className="max-h-full w-full object-contain"
              onClick={(e) => e.stopPropagation()}
            />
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
          <div role="dialog" aria-modal="true" aria-label="Proteção do cliente" className="absolute bottom-0 left-1/2 max-h-[85svh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-2xl bg-background p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1 text-base font-bold">
                <ShoppingBag className="h-4 w-4" /> Loja Oficial
              </h2>
              <button aria-label="Fechar" onClick={() => setProtectionOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-3 flex gap-2 text-[11px] font-semibold">
              <span className="rounded bg-muted px-2 py-1">100% autêntico</span>
              <span className="rounded bg-muted px-2 py-1">Devolução gratuita em 30 dias</span>
              <span className="rounded bg-muted px-2 py-1">Frete grátis</span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Produtos com o selo Oficial vêm diretamente dos proprietários das marcas ou de
              revendedores autorizados, oferecendo benefícios como 100% de autenticidade, frete
              grátis e devoluções gratuitas.
            </p>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex gap-2">
                <BadgeCheck className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>100% autêntico</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Produtos com este selo são 100% autênticos, fornecidos diretamente por
                    proprietários de marcas ou revendedores autorizados.
                  </span>
                </span>
              </li>
              <li className="flex gap-2">
                <Shield className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>Devolução gratuita em 30 dias</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    Devoluções gratuitas no período de 30 dias após receber seu produto. Mudança de
                    ideia é aplicável.
                  </span>
                </span>
              </li>
              <li className="flex gap-2">
                <Truck className="h-5 w-5 shrink-0 text-brand" />
                <span>
                  <strong>Frete grátis</strong>
                  <br />
                  <span className="text-xs text-muted-foreground">
                    O frete grátis é garantido para produtos elegíveis com um gasto mínimo.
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
          <div role="dialog" aria-modal="true" aria-label="Compartilhar" className="absolute bottom-0 left-1/2 max-h-[85svh] w-full max-w-md -translate-x-1/2 overflow-y-auto rounded-t-2xl bg-background p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">Compartilhar</h2>
              <button aria-label="Fechar" onClick={() => setShareOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="no-scrollbar mt-4 flex gap-4 overflow-x-auto">
              {["Copiar Link", "WhatsApp", "Instagram Direct", "Facebook", "Telegram"].map(
                (label) => (
                  <button
                    key={label}
                    onClick={async () => setShareFeedback(await shareStoreLink(product.title, label))}
                    className="flex w-14 shrink-0 flex-col items-center gap-1 text-[10px]"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-muted">
                      {label === "Copiar Link" ? (
                        <Copy className="h-5 w-5" />
                      ) : (
                        <Share2 className="h-5 w-5" />
                      )}
                    </span>
                    {label}
                  </button>
                ),
              )}
            </div>
            {shareFeedback && <p role="status" className="mt-3 text-xs">{shareFeedback}</p>}
            <button
              className="mt-4 w-full rounded-full border border-border py-2.5 text-sm font-semibold"
              onClick={() => setShareOpen(false)}
            >
              Cancelar
            </button>
            <button onClick={() => { setShareOpen(false); setInfoOpen("Denunciar"); }} className="mt-2 w-full py-1 text-xs text-muted-foreground">Denunciar</button>
          </div>
        </div>
      )}
      {infoOpen && <StoreInfoDialog title={infoOpen} onClose={() => setInfoOpen(null)} />}
    </div>
  );
}

function RecommendationCard({ item, currentProductId, onChoose }: { item: StoreProduct; currentProductId: string; onChoose: () => void }) {
  return (
    <article className="overflow-hidden rounded-lg border border-border">
      <Link to="/produto" search={(prev) => nextProductSearch(prev, currentProductId, item.id)} className="block aspect-square overflow-hidden bg-muted/60 p-2">
        <img
          src={item.image}
          alt={item.title}
          loading="lazy"
          width={1024}
          height={1024}
          className="h-full w-full object-contain"
        />
      </Link>
      <div className="p-2">
        <div className="flex gap-1">
          <OfficialTags />
        </div>
        <Link to="/produto" search={(prev) => nextProductSearch(prev, currentProductId, item.id)} className="mt-1 line-clamp-2 text-[12px] font-semibold leading-snug">{item.title}</Link>
        {item.offLabel && <span className="mt-1 inline-flex items-center gap-1 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">
          <Ticket className="h-2.5 w-2.5" />
          {item.offLabel}
        </span>}
        <p className="mt-1">
          <span className="rounded bg-mint px-1.5 py-0.5 text-[10px] font-bold text-mint-foreground">
            Frete grátis
          </span>
        </p>
        {item.soldLabel && <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
          <Star className="h-2.5 w-2.5 fill-star text-star" />
          {item.soldLabel}
        </p>}
        <div className="mt-1 flex items-end justify-between">
          <div>
            <p className="text-[15px] font-extrabold text-brand">{currency(item.price)}</p>
            {item.originalPrice > item.price && <p className="text-[10px] text-muted-foreground line-through">
              {currency(item.originalPrice)}
            </p>}
          </div>
          <Button variant="ghost" size="icon"
            aria-label={`Escolher opções de ${item.title}`}
            className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand"
            onClick={onChoose}
          >
            <ShoppingCart className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}
