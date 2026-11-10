import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { isEditorPreview, useEditorPreviewVersion } from "@/lib/editor-preview";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { currency, orderBumps, shippingOptions } from "@/data/products";
import { useCart } from "@/lib/cart";
import { getSessionId, logStoreEvent, usePresence, type Stage } from "@/lib/analytics";
import { criarCobrancaPix, consultarPagamentoPix } from "@/lib/pix.functions";
import {
  identifyTikTok,
  readClickIds,
  trackAddPaymentInfo,
  trackPlaceAnOrder,
} from "@/lib/tiktok";
import ticketImg from "@/assets/ticket.png";
import tagLoja from "@/assets/tag-loja.png";
import { Button } from "@/components/ui/button";
import { StoreInfoDialog } from "@/components/store/StoreInfoDialog";
import { StoreLogo } from "@/components/store/StoreLogo";
import { paymentCustomerErrors } from "@/lib/payment-customer";
import { useDialogFocus } from "@/lib/dialog-focus";
import { readCheckoutAddress, saveCheckoutAddress } from "@/lib/checkout-address";
import { saveLastOrder, readPaidOrders } from "@/lib/last-order";
import { getPostPurchaseDestination } from "@/lib/post-purchase-flow";
import { copyTextToClipboard } from "@/lib/clipboard";
import { initiateVantraCheckout, linkVantraOrder } from "@/lib/vantra";
import { campaignDestination, purchaseMetadata } from "@/lib/vantra-model";

export const Route = createFileRoute("/checkout")({
  validateSearch: (search: Record<string, unknown>): Record<string, unknown> & { origem?: "oferta" } => ({
    ...search,
    ...(search["origem"] === "oferta" ? { origem: "oferta" as const } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Finalizar pedido — Lar Achadinhos" },
      {
        name: "description",
        content:
          "Revise seu pedido, informe o endereço de entrega, escolha o método de envio e finalize o pagamento via Pix.",
      },
      { property: "og:title", content: "Resumo do pedido — Lar Achadinhos" },
      {
        property: "og:description",
        content: "Endereço, entrega e pagamento via Pix com desconto exclusivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <CheckoutPage variant="02" />,
});

/* ── Tipos ─────────────────────────────────────────────── */
type FieldId =
  | "nome"
  | "telefone"
  | "email"
  | "cep"
  | "estado"
  | "cidade"
  | "bairro"
  | "endereco"
  | "numero"
  | "complemento"
  | "cpf";

type Address = Record<FieldId, string>;

const emptyAddress: Address = {
  nome: "",
  telefone: "",
  email: "",
  cep: "",
  estado: "",
  cidade: "",
  bairro: "",
  endereco: "",
  numero: "",
  complemento: "",
  cpf: "",
};

const SHIPPING_OPTIONS = shippingOptions;

/* Frete grátis vem pré-selecionado para o cliente ver o preço oficial. */
const DEFAULT_SHIPPING = "2";

const CHECKOUT_OFFERS = orderBumps;

/* Dados reais exigidos pela plataforma são validados antes da cobrança. */
const REQUIRED_FIELDS: FieldId[] = [
  "nome",
  "cpf",
  "telefone",
  "cep",
  "endereco",
  "numero",
  "bairro",
  "cidade",
  "estado",
];


/* ── Máscaras ──────────────────────────────────────────── */
const maskTelefone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10)
    return d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3").replace(/-$/, "");
};

const maskCep = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
};

const maskCpfCnpj = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 14);
  if (d.length <= 11) {
    return d
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d{1,2})$/, "$1.$2.$3-$4");
  }
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
};

/* ── Validação de documentos ───────────────────────────── */
const validarCPF = (s: string) => {
  const raw = s.replace(/\D/g, "");
  if (raw.length !== 11 || /^(\d)\1{10}$/.test(raw)) return false;
  const d = raw.split("").map(Number);
  let s1 = 0;
  for (let i = 0; i < 9; i++) s1 += (d[i] ?? 0) * (10 - i);
  let r1 = (s1 * 10) % 11;
  if (r1 >= 10) r1 = 0;
  if (r1 !== (d[9] ?? -1)) return false;
  let s2 = 0;
  for (let i = 0; i < 10; i++) s2 += (d[i] ?? 0) * (11 - i);
  let r2 = (s2 * 10) % 11;
  if (r2 >= 10) r2 = 0;
  return r2 === (d[10] ?? -1);
};

const validarCNPJ = (s: string) => {
  const raw = s.replace(/\D/g, "");
  if (raw.length !== 14 || /^(\d)\1{13}$/.test(raw)) return false;
  const d = raw.split("").map(Number);
  const calc = (len: number) => {
    let sum = 0;
    let pos = len - 7;
    for (let i = len; i >= 1; i--) {
      sum += (d[len - i] ?? 0) * pos--;
      if (pos < 2) pos = 9;
    }
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === (d[12] ?? -1) && calc(13) === (d[13] ?? -1);
};

const FIELD_LABEL: Partial<Record<FieldId, string>> = {
  estado: "o estado",
  cidade: "a cidade",
  bairro: "o bairro",
  endereco: "o endereço",
};

function validarCampo(id: FieldId, raw: string): string | null {
  const v = raw.trim();
  if (id === "email") {
    if (!v) return "Informe seu e-mail para gerar o Pix.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "E-mail inválido. Ex: nome@dominio.com";
  } else if (id === "telefone") {
    const nums = v.replace(/\D/g, "");
    if (!nums) return "Informe seu telefone.";
    if (nums.length < 10 || nums.length > 11) return "Telefone incompleto. Use (DDD) + número.";
    if (+nums.slice(0, 2) < 11) return "DDD inválido.";
  } else if (id === "nome") {
    if (!v) return "Informe seu nome completo.";
    if (v.split(/\s+/).filter((p) => p.length >= 2).length < 2) return "Digite nome e sobrenome.";
  } else if (id === "cpf") {
    const nums = v.replace(/\D/g, "");
    if (!nums) return "Informe seu CPF.";
    if (nums.length <= 11) {
      if (!validarCPF(nums)) return "CPF inválido. Verifique o número.";
    } else if (!validarCNPJ(nums)) return "CNPJ inválido. Verifique o número.";

  } else if (id === "cep") {
    if (!v) return "Informe seu CEP.";
    if (v.replace(/\D/g, "").length !== 8) return "CEP inválido. O CEP deve ter 8 dígitos.";
  } else if (id === "numero") {
    if (!v) return 'Adicione o número da casa. Se não tem número, escreva "SN".';
    if (v.length > 10) return "Número inválido. Informe apenas o número da casa.";
  } else if (id === "endereco") {
    if (!v) return "Endereço inválido. Informe o nome da rua ou avenida.";
    if (v.length < 3) return "Endereço incompleto. Informe o nome completo da rua ou avenida.";
  } else if (id === "estado") {
    if (!v) return "Informe o estado (UF).";
    if (!/^[A-Za-z]{2}$/.test(v)) return "Estado inválido. Use a sigla, ex: SP.";
  } else if (id === "cidade") {
    if (!v) return "Informe a cidade.";
    if (v.length < 2) return "Cidade inválida. Verifique o nome da cidade.";
  } else if (id === "bairro") {
    if (!v) return "Informe o bairro.";
    if (v.length < 2) return "Bairro inválido. Verifique o nome do bairro.";
  } else if (id !== "complemento") {
    if (!v) return `Informe ${FIELD_LABEL[id] ?? "o campo"}.`;
  }
  return null;
}

/* ── Contador do cupom ─────────────────────────────────── */
function useCouponCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  if (left <= 0) return null;
  const hh = String(Math.floor(left / 3600)).padStart(2, "0");
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

const ttkInput =
  "w-full border-0 border-b border-input bg-transparent py-2 text-[15px] outline-none transition-colors placeholder:text-muted-foreground/80 focus:border-brand";

export function CheckoutPage({ variant = "02" }: { variant?: "01" | "02" }) {
  useEditorPreviewVersion();
  const { items, subtotal, count, setQuantity, removeItem, addItem, loaded: cartLoaded } = useCart();
  const { origem } = useSearch({ strict: false }) as { origem?: "oferta" };
  const [placedStage, setPlacedStage] = useState<Stage>("checkout");
  usePresence(placedStage);
  const coupon = useCouponCountdown(5 * 60 * 60);

  const [form, setForm] = useState<Address>(emptyAddress);
  const [saved, setSaved] = useState<Address | null>(null);
  const [addressLoaded, setAddressLoaded] = useState(false);
  useEffect(() => {
    const address = readCheckoutAddress();
    if (address) {
      setForm(address);
      setSaved(address);
    }
    setAddressLoaded(true);
  }, []);
  const [errors, setErrors] = useState<Partial<Record<FieldId, string>>>({});
  const [addressOpen, setAddressOpen] = useState(false);
  const [cepMsg, setCepMsg] = useState<{ text: string; kind: "info" | "ok" | "error" } | null>(null);
  const [shipping, setShipping] = useState<string | null>(DEFAULT_SHIPPING);
  const shippingLoading = false;
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [cardModal, setCardModal] = useState(false);
  const [infoOpen, setInfoOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [placed, setPlaced] = useState(false);
  const [orderId, setOrderId] = useState<string | null>(null);
  const transactionId = useRef<string | null>(null);
  const [pixCode, setPixCode] = useState<string | null>(null);
  const [pixImage, setPixImage] = useState<string | null>(null);
  const [pixAviso, setPixAviso] = useState<string | null>(null);
  const [pixCopiado, setPixCopiado] = useState(false);
  const [pago, setPago] = useState(false);
  const [offerQuantities, setOfferQuantities] = useState<Record<string, number>>(() =>
    Object.fromEntries(CHECKOUT_OFFERS.map((offer) => [offer.id, 1])),
  );
  const lastCep = useRef("");
  const currentCep = useRef("");
  const paymentAttempt = useRef<string | null>(null);
  const trackingToken = useRef<string | null>(null);
  const processingRef = useRef(false);
  const autoOfferStarted = useRef(false);
  useDialogFocus(addressOpen);
  const pedidoTracked = useRef<{ id: string; title: string; price: number; quantity: number }[]>([]);
  const pedidoValor = useRef(0);
  const compraEnviada = useRef<string | null>(null);
  const gerarPix = useServerFn(criarCobrancaPix);
  const conferirPix = useServerFn(consultarPagamentoPix);

  // Marca cada passo do checkout uma única vez por visita, para o painel
  // mostrar exatamente onde a pessoa parou (campo por campo).
  const passos = useRef<Set<string>>(new Set());
  const passo = (nome: string) => {
    if (passos.current.has(nome)) return;
    passos.current.add(nome);
    void logStoreEvent(nome);
  };

  useEffect(() => {
    initiateVantraCheckout(origem === "oferta");
    passo("Etapa:checkout_aberto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Aviso fixo de endereço: aparece no primeiro toque/rolagem da pessoa
  // e só some depois que o endereço é salvo (ela não consegue dispensá-lo).
  const [avisoEndereco, setAvisoEndereco] = useState(false);
  useEffect(() => {
    if (saved || placed) return;
    const ativar = () => {
      setAvisoEndereco((v) => {
        if (!v) passo("Etapa:aviso_endereco_mostrado");
        return true;
      });
    };
    window.addEventListener("touchstart", ativar, { passive: true });
    window.addEventListener("wheel", ativar, { passive: true });
    return () => {
      window.removeEventListener("touchstart", ativar);
      window.removeEventListener("wheel", ativar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved, placed]);

  // Gera a imagem do QR Code do copia e cola (só no navegador).
  useEffect(() => {
    if (!pixCode) {
      setPixImage(null);
      return;
    }
    let ativo = true;
    void (async () => {
      try {
        const QR = await import("qrcode");
        const url = await QR.toDataURL(pixCode, { width: 460, margin: 1 });
        if (ativo) setPixImage(url);
      } catch {
        /* sem imagem, o copia e cola continua funcionando */
      }
    })();
    return () => {
      ativo = false;
    };
  }, [pixCode]);

  // Confere na plataforma de pagamento se o Pix já foi pago.
  useEffect(() => {
    if (!placed || !orderId || pago) return;
    let ativo = true;
    const checar = async () => {
      try {
        const res = await conferirPix({ data: { orderId, ...(trackingToken.current ? { trackingToken: trackingToken.current } : {}) } });
        if (ativo && res.paid) {
          saveLastOrder({ id: orderId, total: pedidoValor.current, email: form.email || saved?.email || "",
            ...(transactionId.current ? { transactionId: transactionId.current } : {}),
            ...(trackingToken.current ? { trackingToken: trackingToken.current } : {}),
            items: items.map(({ id, title, quantity, price }) => ({ id, title, quantity, price })),
          });
          setPago(true);
          // Compra também pelo navegador (mesmo event_id do servidor: sem duplicar).
          if (compraEnviada.current !== orderId) {
            compraEnviada.current = orderId;
            window.__lovableEvents?.track?.("project.pix_payment_confirmed", {});
          }
          const postPurchaseDestination = getPostPurchaseDestination(items);
          if (postPurchaseDestination) {
            window.location.replace(campaignDestination(postPurchaseDestination, window.location.search));
          } else if (res.trackingReady && trackingToken.current) {
            window.location.replace(`${campaignDestination("/rastreio", window.location.search)}#pedido=${encodeURIComponent(orderId)}&acesso=${trackingToken.current}`);
          }
        }
      } catch {
        /* silencioso: o cliente continua vendo o Pix */
      }
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const poll = async () => { await checar(); if (ativo) timer = setTimeout(() => void poll(), 6000); };
    void poll();
    return () => {
      ativo = false;
      if (timer) clearTimeout(timer);
    };
  }, [placed, orderId, pago, conferirPix]);

  const copiarPix = async () => {
    if (!pixCode) return;
    if (!(await copyTextToClipboard(pixCode))) {
      showToast("Não foi possível copiar. Selecione o código Pix e copie manualmente.");
      return;
    }
    passo("Etapa:pix_copiado");
    setPixCopiado(true);
    showToast("Código Pix copiado");
    setTimeout(() => setPixCopiado(false), 2500);
  };

  const showToast = (message: string) => {
    setToast(message);
    setTimeout(() => setToast(null), 2000);
  };

  const originalTotal = useMemo(
    () => items.reduce((acc, i) => acc + i.originalPrice * i.quantity, 0),
    [items],
  );
  const discount = Math.max(0, originalTotal - subtotal);
  const shippingOption = SHIPPING_OPTIONS.find((o) => o.id === shipping) ?? null;
  const shippingCost = shippingOption ? shippingOption.preco : 0;
  const total = subtotal + shippingCost;
  const itemsLabel = `${count} ${count === 1 ? "item" : "itens"}`;

  const setField = (id: FieldId, value: string) => {
    if (value.trim()) { passo("FormStarted"); passo(`Campo:${id}`); }
    setForm((f) => ({ ...f, [id]: value }));
    setErrors((e) => ({ ...e, [id]: undefined }));
  };

  const blurField = (id: FieldId) => {
    const msg = validarCampo(id, form[id]);
    if (msg) passo(`ErroCampo:${id}`);
    setErrors((e) => ({ ...e, [id]: msg ?? undefined }));
  };

  const lookupCep = async (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    currentCep.current = digits;
    if (digits.length !== 8) {
      setCepMsg(null);
      return;
    }
    if (digits === lastCep.current) return;
    lastCep.current = digits;
    setCepMsg({ text: "Buscando seu endereço...", kind: "info" });
    type Cep = { uf: string; localidade: string; bairro: string; logradouro: string };
    const buscar = async (): Promise<Cep> => {
      try {
        const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`, { signal: AbortSignal.timeout(2500) });
        const data = (await res.json()) as Partial<Cep> & { erro?: boolean };
        if (!res.ok || data.erro) throw new Error("CEP não encontrado");
        return {
          uf: data.uf ?? "",
          localidade: data.localidade ?? "",
          bairro: data.bairro ?? "",
          logradouro: data.logradouro ?? "",
        };
      } catch {
        // Segunda fonte, para o cliente não travar se a primeira falhar
        const res = await fetch(`https://brasilapi.com.br/api/cep/v1/${digits}`, { signal: AbortSignal.timeout(2500) });
        if (!res.ok) throw new Error("CEP não encontrado");
        const b = (await res.json()) as {
          state?: string;
          city?: string;
          neighborhood?: string;
          street?: string;
        };
        return {
          uf: b.state ?? "",
          localidade: b.city ?? "",
          bairro: b.neighborhood ?? "",
          logradouro: b.street ?? "",
        };
      }
    };
    try {
      const data = await buscar();
      if (currentCep.current !== digits) return;
      setForm((f) => ({
        ...f,
        endereco: data.logradouro.trim() || f.endereco,
        bairro: data.bairro.trim() || f.bairro,
        cidade: data.localidade.trim() || f.cidade,
        estado: data.uf.trim().toUpperCase() || f.estado,
      }));
      // Some com os avisos vermelhos do que acabou de ser preenchido
      setErrors((e) => {
        const next = { ...e };
        for (const id of ["cep", "endereco", "bairro", "cidade", "estado"] as FieldId[]) {
          delete next[id];
        }
        return next;
      });

      passo("Etapa:cep_encontrado");
      setCepMsg({ text: "Endereço preenchido. Só falta o número da casa.", kind: "ok" });
      if (typeof document !== "undefined") {
        const numero = document.getElementById("numero") as HTMLInputElement | null;
        numero?.focus();
      }
    } catch {
      if (currentCep.current !== digits) return;
      lastCep.current = "";
      passo("Etapa:cep_nao_encontrado");
      setCepMsg({
        text: "Não achamos esse CEP. Confira os números ou preencha o endereço abaixo.",
        kind: "error",
      });
    }
  };


  const validarTudo = () => {
    const next: Partial<Record<FieldId, string>> = {};
    for (const id of [...REQUIRED_FIELDS, "email"] as FieldId[]) {
      const msg = validarCampo(id, form[id]);
      if (msg) next[id] = msg;
    }
    Object.assign(next, paymentCustomerErrors({ email: form.email, documento: form.cpf }));
    setErrors(next);
    if (Object.keys(next).length) requestAnimationFrame(() => document.getElementById(Object.keys(next)[0] ?? "nome")?.focus());
    return Object.keys(next).length === 0;
  };

  const carregarFretes = () => setShipping((cur) => cur ?? DEFAULT_SHIPPING);

  const salvarEndereco = () => {
    passo("CheckoutContinue");
    if (!validarTudo()) {
      passo("Etapa:endereco_recusado");
      return;
    }
    passo("Etapa:endereco_salvo");
    saveCheckoutAddress(form);
    setSaved({ ...form });
    setAddressOpen(false);
    carregarFretes();
  };

  const finalizarCompra = async () => {
    if (processingRef.current) return;
    passo("Etapa:pedido_clicado");
    if (items.length === 0) {
      passo("Etapa:carrinho_vazio");
      showToast("Seu carrinho está vazio. Adicione um produto para continuar.");
      return;
    }
    if (!validarTudo()) {
      passo("Etapa:pedido_travado_no_endereco");
      setAddressOpen(true);
      return;
    }
    if (!shippingOption) {
      passo("Etapa:sem_frete");
      showToast("Selecione um frete antes de finalizar.");
      return;
    }
    passo("AddPaymentInfo");
    processingRef.current = true;
    setProcessing(true);
    const tracked = items.map((item) => ({
      id: item.id,
      title: item.title,
      price: item.price,
      quantity: item.quantity,
    }));
    void identifyTikTok({
      email: form.email || saved?.email || undefined,
      phone: form.telefone || saved?.telefone || undefined,
    });
    pedidoTracked.current = tracked;
    pedidoValor.current = total;
    const pedido = {
      campaignParams: Object.fromEntries(new URLSearchParams(window.location.search)),
      parentOrder: (() => { const parent = readPaidOrders().find(order => purchaseMetadata(order.items ?? []).role === "front"); return parent?.trackingToken ? {id:parent.id,trackingToken:parent.trackingToken} : undefined; })(),
      paymentAttempt: paymentAttempt.current ?? (paymentAttempt.current = crypto.randomUUID()),
      sessionId: getSessionId(),
      amount: total,
      shippingFee: shippingCost,
      shippingId: shippingOption.id,
      items: items.map((item) => ({
        id: item.id,
        title: item.title,
        quantity: item.quantity,
        price: item.price,
      })),
      customer: {
        nome: form.nome || saved?.nome || "",
        telefone: form.telefone || saved?.telefone || "",
        email: form.email || saved?.email || "",
        documento: form.cpf || saved?.cpf || "",
        cep: form.cep || saved?.cep || "",
        endereco: form.endereco || saved?.endereco || "",
        numero: form.numero || saved?.numero || "",
        complemento: form.complemento || saved?.complemento || "",
        bairro: form.bairro || saved?.bairro || "",
        cidade: form.cidade || saved?.cidade || "",
        estado: form.estado || saved?.estado || "",
        frete: shippingOption.titulo,
        ...readClickIds(),
      },
    };
    try {
      if (!trackingToken.current) trackingToken.current = Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, "0")).join("");
      if (isEditorPreview()) {
        const message = "Prévia do editor: nenhum Pix, pedido ou cobrança é criado aqui.";
        setPixAviso(message);
        showToast(message);
        return;
      }
      const res = await gerarPix({ data: { ...pedido, trackingToken: trackingToken.current } });
      if (!res.orderId || !res.qrcode) {
        passo("Etapa:pix_falhou");
        if (res.retryable) paymentAttempt.current = null;
        const message = res.aviso || "Não foi possível gerar o Pix agora.";
        setPixAviso(message);
        if (res.fieldErrors) {
          setErrors(res.fieldErrors);
          setAddressOpen(true);
          requestAnimationFrame(() => document.getElementById(Object.keys(res.fieldErrors ?? {})[0] ?? "email")?.focus());
        }
        showToast(message);
        return;
      }
      passo("Etapa:pix_gerado");
      window.__lovableEvents?.track?.("project.pix_generated", {});
      setOrderId(res.orderId);
      transactionId.current = res.transactionId ?? null;
      if (res.transactionId) linkVantraOrder(res.transactionId);
      setPixCode(res.qrcode);
      setPixAviso(res.aviso);
      trackAddPaymentInfo(tracked, total, "Pix");
      trackPlaceAnOrder(tracked, total);
      setPlaced(true);
      setPlacedStage("pagamento");
      window.scrollTo(0, 0);
    } catch {
      passo("Etapa:pix_falhou");
      const message = "Não foi possível gerar o Pix agora. Confira sua conexão e tente novamente.";
      setPixAviso(message);
      showToast(message);
    } finally {
      processingRef.current = false;
      setProcessing(false);
    }
  };

  // Oferta aceita: usa os dados reais já salvos, depois que carrinho e endereço
  // terminarem de carregar. As validações e a trava de tentativa são as mesmas.
  useEffect(() => {
    if (origem !== "oferta" || autoOfferStarted.current || !cartLoaded || !addressLoaded || placed || processingRef.current) return;
    autoOfferStarted.current = true;
    void finalizarCompra();
    // finalizarCompra usa o estado hidratado acima; a trava impede repetição.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origem, cartLoaded, addressLoaded, placed]);

  const editarPedido = () => {
    paymentAttempt.current = null;
    setPlaced(false);
    setOrderId(null);
    setPixCode(null);
    setPixAviso(null);
    setPago(false);
    setPlacedStage("checkout");
    window.scrollTo(0, 0);
  };

  const maskedPhone = (() => {
    const digits = (saved?.telefone ?? "").replace(/\D/g, "");
    if (digits.length <= 4) return saved?.telefone ?? "";
    return `(${digits.slice(0, 2)}) ${digits.slice(2, -4).replace(/\d/g, "*")}${digits.slice(-4)}`;
  })();

  if (placed && variant === "02" && !pago) {
    return (
      <PixTikTokScreen
        total={total}
        pixCode={pixCode}
        pixImage={pixImage}
        pixAviso={pixAviso}
        copiado={pixCopiado}
        onCopy={copiarPix}
        orderId={orderId}
        items={items}
      />
    );
  }

  if (placed) {
    return (
      <div className="min-h-screen bg-page px-4 py-8">
        <div className="mx-auto w-full max-w-md rounded-2xl bg-background p-6 text-center shadow-sm">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          </span>
          <h1 className="mt-4 text-lg font-bold">
            {pago ? "Pagamento confirmado!" : "Pedido gerado!"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {pago ? (
              <>
                Recebemos seu pagamento de{" "}
                <strong className="text-foreground">{currency(total)}</strong>. Em instantes você
                recebe a confirmação e o código de rastreio por e-mail.
              </>
            ) : (
              <>
                Pague o Pix de <strong className="text-foreground">{currency(total)}</strong> para
                confirmar sua compra. Você recebe as atualizações e o código de rastreio por e-mail.
              </>
            )}
          </p>
          {orderId && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              Pedido {orderId.slice(0, 8).toUpperCase()}
            </p>
          )}

          {!pago && pixCode && (
            <div className="mt-5 rounded-xl border border-border p-4">
              {pixImage ? (
                <img
                  src={pixImage}
                  alt="QR Code do Pix para pagar o pedido"
                  className="mx-auto h-44 w-44 rounded-lg"
                />
              ) : (
                <p className="text-[12px] text-muted-foreground">Gerando o QR Code...</p>
              )}
              <p className="mt-3 text-[12px] font-semibold">
                Escaneie o QR Code no app do seu banco ou use o Pix copia e cola:
              </p>
              <p className="mt-2 break-all rounded-lg bg-page p-2.5 text-left text-[10px] leading-relaxed text-muted-foreground">
                {pixCode}
              </p>
              <button
                type="button"
                onClick={copiarPix}
                className={`mt-3 w-full rounded-full py-3 text-sm font-bold ${
                  pixCopiado
                    ? "bg-pix-copied text-pix-copied-foreground"
                    : "bg-pix-copy text-pix-copy-foreground"
                }`}
              >
                {pixCopiado ? "Código copiado!" : "Copiar código Pix"}
              </button>
              <p className="mt-2 text-[11px] text-muted-foreground">
                A confirmação é automática — deixe esta tela aberta após pagar.
              </p>
            </div>
          )}

          {!pago && pixAviso && (
            <p className="mt-4 rounded-lg bg-page p-3 text-[12px] text-muted-foreground">
              {pixAviso}
            </p>
          )}

          <div className="mt-5 rounded-xl border border-dashed border-border p-4 text-left">
            <p className="text-[13px] font-bold">Itens do pedido</p>
            <ul className="mt-2 space-y-1">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-[12px]">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">
                    {item.title} × {item.quantity}
                  </span>
                  <span className="font-semibold">{currency(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>


          <Link
            to="/loja"
            className="mt-2.5 block rounded-full border border-border py-3.5 text-sm font-bold"
          >
            Voltar à loja
          </Link>
        </div>
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-page text-[14px]">
      <div className="mx-auto max-w-md">
        {/* HEADER */}
        <header className="fixed left-1/2 top-0 z-40 flex h-12 w-full max-w-md -translate-x-1/2 items-center bg-background shadow-[0_1px_4px_rgba(0,0,0,.08)]">
          <Link to="/carrinho" aria-label="Voltar" className="grid h-12 w-11 place-items-center">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </Link>
          <h1 className="flex-1 text-center text-[15px] font-semibold">Resumo do pedido</h1>
          <div className="w-11" />
        </header>

        <main className="pb-44 pt-12">
          {/* ENDEREÇO */}
          <section className="mt-2 bg-background">
            {!saved ? (
              <button
                onClick={() => { passo("Etapa:endereco_aberto"); setAddressOpen(true); }}
                className="flex w-full items-center justify-between p-4 text-left"
              >
                <span className="flex items-center gap-2.5">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  <span className="text-sm font-semibold">Endereço de envio</span>
                </span>
                <span className="flex items-center gap-1 text-sm font-semibold text-brand">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  Adicionar endereço
                </span>
              </button>
            ) : (
              <button
                onClick={() => { passo("Etapa:endereco_aberto"); setAddressOpen(true); }}
                className="flex w-full items-center gap-3 p-4 text-left"
              >
                <span className="shrink-0 text-brand">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold">
                    {saved.nome.split(" ")[0]} • {maskedPhone}
                  </span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {saved.endereco}
                    {saved.numero ? `, ${saved.numero}` : ""}
                    {saved.bairro ? ` - ${saved.bairro}` : ""}
                    {saved.cidade ? `, ${saved.cidade}` : ""}
                  </span>
                </span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-border">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            )}
          </section>

          {/* SEPARADOR COLORIDO */}
          <div
            className="h-[5px]"
            style={{
              background:
                "repeating-linear-gradient(90deg,#ff4f8b 0,#ff4f8b 35%,transparent 35%,transparent 45%,#3cc8f1 45%,#3cc8f1 80%,transparent 80%,transparent 100%)",
              backgroundSize: "32px 5px",
            }}
          />

          {/* PRODUTOS */}
          <section className="mt-2 bg-background">
            <div className="flex items-center justify-between border-b border-muted px-4 py-3">
              <div className="flex items-center gap-2">
                <StoreLogo className="size-8" />
                <span className="text-[13px] font-semibold">
                   Lar Achadinhos ({itemsLabel})
                </span>
                <img src={tagLoja} alt="Loja Estrela" className="h-4 w-auto shrink-0" />
              </div>
            </div>

            {items.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted-foreground">
                 Seu carrinho está vazio.
              </p>
            ) : (
              items.map((item) => {
                const off =
                  item.originalPrice > item.price
                    ? Math.round((1 - item.price / item.originalPrice) * 100)
                    : 0;
                return (
                  <div key={item.id} className="border-b border-muted px-4 py-3.5">
                    <div className="flex gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[10px] bg-muted">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-2 flex-1 text-[13px] font-semibold leading-snug">
                            {item.title}
                          </h3>
                          <button
                            aria-label="Remover item"
                            onClick={() => removeItem(item.id)}
                            className="shrink-0 text-border"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </button>
                        </div>
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground">
                            <polyline points="1 4 1 10 7 10" />
                            <path d="M3.51 15a9 9 0 1 0 .49-3.5" />
                          </svg>
                          <span className="text-[10px] font-medium text-muted-foreground">
                            Devolução gratuita
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-base font-extrabold text-brand">
                              {currency(item.price)}
                            </span>
                            {off > 0 && (
                              <>
                                <span className="text-[11px] text-muted-foreground line-through">
                                  {currency(item.originalPrice)}
                                </span>
                                <span className="rounded-[3px] bg-brand px-1.5 py-px text-[10px] font-bold text-brand-foreground">
                                  {off}%OFF
                                </span>
                              </>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center overflow-hidden rounded-full border border-border">
                            <button
                              aria-label="Diminuir"
                              onClick={() => setQuantity(item.id, item.quantity - 1)}
                              className="grid h-7 w-[30px] place-items-center border-r border-border text-lg font-light"
                            >
                              −
                            </button>
                            <span className="px-2.5 text-[13px] font-bold">{item.quantity}</span>
                            <button
                              aria-label="Aumentar"
                              disabled={item.quantity >= 99}
                              onClick={() => setQuantity(item.id, item.quantity + 1)}
                              className="grid h-7 w-[30px] place-items-center border-l border-border text-lg font-bold text-brand"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="1" y="3" width="15" height="13" />
                        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                        <circle cx="5.5" cy="18.5" r="2.5" />
                        <circle cx="18.5" cy="18.5" r="2.5" />
                      </svg>
                      <span>Chega em 3 a 7 dias úteis, com envio padrão</span>
                    </div>
                  </div>
                );
              })
            )}
          </section>

          {/* DESCONTO */}
          <section className="mt-2 flex items-center gap-3 bg-background px-4 py-3">
            <img src={ticketImg} alt="" className="h-5 w-5 shrink-0 object-contain" />
             <span className="flex-1 text-[13px] text-muted-foreground">Desconto exclusivo</span>
            <span className="rounded-full bg-brand px-3 py-[3px] text-xs font-bold text-brand-foreground">
              {currency(discount)}
            </span>
          </section>

          {/* RESUMO FINANCEIRO */}
          <section className="mt-2 bg-background p-4">
            <button
              onClick={() => setSummaryOpen((v) => !v)}
              className="flex w-full items-center justify-between"
            >
               <span className="text-sm font-bold">Resumo do carrinho ({itemsLabel})</span>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className={`text-muted-foreground transition-transform ${summaryOpen ? "" : "rotate-180"}`}
              >
                <path d="M18 15l-6-6-6 6" />
              </svg>
            </button>

            {summaryOpen && (
              <div className="mt-3">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Subtotal produto
                </p>
                <div className="mb-1.5 flex justify-between text-[13px]">
                  <span className="text-muted-foreground">Preço original</span>
                   <span>{currency(originalTotal)}</span>
                </div>
                <div className="mb-3.5 flex justify-between text-[13px] font-medium text-brand">
                  <span>Desconto</span>
                   <span>{currency(discount)}</span>
                </div>
                 <div className="mb-1 flex justify-between text-[13px]">
                   <span className="text-muted-foreground">Frete</span>
                   <span className="font-medium">{currency(shippingCost)}</span>
                 </div>
              </div>
            )}

            <div className="mt-3.5 flex items-end justify-between border-t border-muted pt-3.5">
              <div>
                <p className="text-[15px] font-bold">Total</p>
                <p className="text-[11px] text-muted-foreground">Impostos inclusos</p>
              </div>
              <p className="text-[20px] font-extrabold">{currency(total)}</p>
            </div>
          </section>

          {/* MÉTODO DE ENTREGA */}
           <section className="mt-2 bg-background">
              <div className="flex items-center gap-2 border-b border-muted px-4 pb-2 pt-3">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="3" width="15" height="13" />
                  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                  <circle cx="5.5" cy="18.5" r="2.5" />
                  <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
                <span className="text-sm font-bold">Método de entrega</span>
              </div>
              <div className="flex flex-col gap-2 px-4 pb-3 pt-2">
                 {shippingLoading ? (
                  <div className="flex items-center gap-2 py-3 text-[13px] text-muted-foreground">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="8" x2="12" y2="12" />
                    </svg>
                    Carregando fretes…
                  </div>
                ) : (
                  SHIPPING_OPTIONS.map((opt) => {
                    const active = shipping === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => { passo(`Etapa:frete_${opt.id}`); setShipping(opt.id); }}
                        className={`flex items-center justify-between gap-3 rounded-xl border-2 px-3.5 py-3 text-left transition-colors ${
                          active ? "border-brand bg-brand-soft" : "border-border bg-background"
                        }`}
                      >
                        <span className="flex min-w-0 flex-1 items-center gap-3">
                          <span
                            className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${
                              active ? "border-brand" : "border-border"
                            }`}
                          >
                            {active && <span className="h-2 w-2 rounded-full bg-brand" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-bold">
                              {opt.titulo}
                            </span>
                            <span className="mt-px block truncate text-[11px] text-muted-foreground">
                               Receba em até {opt.dias} dia{opt.dias > 1 ? "s" : ""} úteis
                            </span>
                          </span>
                        </span>
                        <span className="shrink-0 text-sm font-bold">{currency(opt.preco)}</span>
                      </button>
                    );
                  })
                )}
              </div>
             </section>

           {CHECKOUT_OFFERS.length > 0 && <section className="mt-2 bg-background px-4 py-4">
             <h3 className="mb-3 text-center text-sm font-semibold">
               Acho que você vai gostar destas ofertas ;)
             </h3>
             <div className="space-y-3">
               {CHECKOUT_OFFERS.map((offer) => {
                 const quantity = offerQuantities[offer.id] ?? 1;
                 const inCart = items.some((item) => item.id === offer.id);
                 return (
                   <article key={offer.id} className="rounded-lg border border-dashed border-border p-3">
                     <div className="flex gap-3">
                       <img src={offer.image} alt={offer.title} className="h-16 w-16 shrink-0 rounded bg-muted object-cover" />
                       <div className="min-w-0 flex-1">
                         <p className="line-clamp-2 text-sm font-semibold leading-snug">{offer.title}</p>
                         <p className="mt-1 text-xs text-muted-foreground line-through">{currency(offer.originalPrice)}</p>
                         <p className="text-sm font-bold">
                           {currency(offer.price)} <span className="font-medium text-success">({currency(offer.originalPrice - offer.price)} OFF)</span>
                         </p>
                         <div className="mt-2 flex items-center justify-between">
                           <div className="flex h-8 items-center overflow-hidden rounded-lg bg-muted">
                             <button className="h-8 w-8" aria-label={`Diminuir ${offer.title}`} onClick={() => setOfferQuantities((current) => ({ ...current, [offer.id]: Math.max(1, quantity - 1) }))}>-</button>
                             <span className="grid h-8 w-8 place-items-center text-xs">{quantity}</span>
                             <button className="h-8 w-8" aria-label={`Aumentar ${offer.title}`} onClick={() => setOfferQuantities((current) => ({ ...current, [offer.id]: quantity + 1 }))}>+</button>
                           </div>
                           <span className="text-[11px] text-muted-foreground">{inCart ? "No carrinho" : "Nenhum no carrinho"}</span>
                         </div>
                       </div>
                     </div>
                     {inCart ? (
                       <button
                         className="mt-2.5 w-full rounded-md border border-border py-2.5 text-sm font-semibold"
                         onClick={() => removeItem(offer.id)}
                       >
                         Remover item
                       </button>
                     ) : (
                       <button
                         className="mt-2.5 w-full rounded-md bg-success py-2.5 text-sm font-semibold text-brand-foreground"
                         onClick={() => addItem({ id: offer.id, title: offer.title, image: offer.image, price: offer.price, originalPrice: offer.originalPrice }, quantity)}
                       >
                         Adicionar item
                       </button>
                     )}
                   </article>
                 );
               })}
             </div>
           </section>}

          {/* PAGAMENTO */}
          <section className="mt-2 bg-background p-4">
            <h3 className="mb-4 text-sm font-bold">Método de pagamento</h3>

            {/* Pix */}
            <label className="flex cursor-pointer items-center gap-3 border-b border-muted py-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center">
                 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="38" height="38" aria-hidden="true" className="text-pix-logo">
                  <path fill="currentColor" d="M11.9,12h-0.68l8.04-8.04c2.62-2.61,6.86-2.61,9.48,0L36.78,12H36.1c-1.6,0-3.11,0.62-4.24,1.76 l-6.8,6.77c-0.59,0.59-1.53,0.59-2.12,0l-6.8-6.77C15.01,12.62,13.5,12,11.9,12z" />
                  <path fill="currentColor" d="M36.1,36h0.68l-8.04,8.04c-2.62,2.61-6.86,2.61-9.48,0L11.22,36h0.68c1.6,0,3.11-0.62,4.24-1.76 l6.8-6.77c0.59-0.59,1.53-0.59,2.12,0l6.8,6.77C32.99,35.38,34.5,36,36.1,36z" />
                  <path fill="currentColor" d="M44.04,28.74L38.78,34H36.1c-1.07,0-2.07-0.42-2.83-1.17l-6.8-6.78c-1.36-1.36-3.58-1.36-4.94,0 l-6.8,6.78C13.97,33.58,12.97,34,11.9,34H9.22l-5.26-5.26c-2.61-2.62-2.61-6.86,0-9.48L9.22,14h2.68c1.07,0,2.07-0.42,2.83,1.17 l6.8,6.78c0.68,0.68,1.58,1.02,2.47,1.02s1.79-0.34,2.47-1.02l6.8-6.78C34.03,14.42,35.03,14,36.1,14h2.68l5.26,5.26 C46.65,21.88,46.65,26.12,44.04,28.74z" />
                </svg>
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Pix</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  Aprovação imediata
                </span>
              </span>
              <input
                type="radio"
                name="pagamento"
                defaultChecked
                className="h-4 w-4 accent-brand"
                readOnly
              />
            </label>

            {/* Cartão de crédito */}
            <button
              onClick={() => setCardModal(true)}
              className="flex w-full items-center gap-3 border-b border-muted py-3.5 text-left"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-muted text-muted-foreground">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="4" width="22" height="16" rx="2" />
                  <line x1="1" y1="10" x2="23" y2="10" />
                </svg>
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Cartão de crédito</span>
                <span className="mt-[3px] inline-block rounded-full bg-info px-2 py-0.5 text-[10px] font-bold text-info-foreground">
                  Indisponível nesta oferta
                </span>
                <span className="mt-1.5 flex items-center gap-1">
                  <svg width="34" height="22" viewBox="0 0 34 22" xmlns="http://www.w3.org/2000/svg">
                    <rect width="34" height="22" rx="3" fill="#1A1F71" />
                    <text x="17" y="15" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="Arial,sans-serif" letterSpacing="0.5">VISA</text>
                  </svg>
                  <svg width="34" height="22" viewBox="0 0 34 22" xmlns="http://www.w3.org/2000/svg">
                    <rect width="34" height="22" rx="3" fill="#252525" />
                    <circle cx="13" cy="11" r="7" fill="#EB001B" opacity=".95" />
                    <circle cx="21" cy="11" r="7" fill="#F79E1B" opacity=".95" />
                    <ellipse cx="17" cy="11" rx="3.2" ry="7" fill="#FF5F00" />
                  </svg>
                  <svg width="34" height="22" viewBox="0 0 34 22" xmlns="http://www.w3.org/2000/svg">
                    <rect width="34" height="22" rx="3" fill="#000" />
                    <text x="17" y="15" textAnchor="middle" fill="#FFD700" fontSize="10" fontWeight="bold" fontFamily="Arial,sans-serif">elo</text>
                  </svg>
                  <svg width="34" height="22" viewBox="0 0 34 22" xmlns="http://www.w3.org/2000/svg">
                    <rect width="34" height="22" rx="3" fill="#B12029" />
                    <text x="17" y="15" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="bold" fontFamily="Arial,sans-serif">hiper</text>
                  </svg>
                  <svg width="34" height="22" viewBox="0 0 34 22" xmlns="http://www.w3.org/2000/svg">
                    <rect width="34" height="22" rx="3" fill="#007BC1" />
                    <text x="17" y="15" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="bold" fontFamily="Arial,sans-serif">AMEX</text>
                  </svg>
                </span>
              </span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="shrink-0 text-border">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>

            {/* Boleto */}
            <label className="flex items-center gap-3 py-3.5 opacity-50">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-muted">
                <img src={ticketImg} alt="" className="h-[22px] w-[22px] object-contain" />
              </span>
              <span className="flex-1">
                <span className="block text-sm font-semibold">Boleto Bancário</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  Até 2 dias úteis
                </span>
              </span>
              <input type="radio" name="pagamento" disabled className="h-4 w-4" />
            </label>

            <button
              onClick={() => setCardModal(true)}
              className="mt-3 text-xs font-medium text-info"
            >
              Ver todos os métodos ›
            </button>
          </section>

          {pixAviso && (
            <p role="alert" className="mx-4 my-3 border-l-2 border-destructive bg-brand-soft p-3 text-sm text-destructive">{pixAviso}</p>
          )}

          {/* TERMOS */}
          <p className="px-8 py-5 text-center text-[11px] leading-relaxed text-muted-foreground">
            Ao continuar, você concorda com os <Button variant="link" className="h-auto p-0 text-[11px]" onClick={() => setInfoOpen("Termos de Serviços")}>Termos de Serviços</Button>{" "}
            e a <Button variant="link" className="h-auto p-0 text-[11px]" onClick={() => setInfoOpen("Política de Privacidade")}>Política de Privacidade</Button>.
          </p>
        </main>

        {/* FOOTER FIXO */}
        <footer className="fixed bottom-0 left-1/2 z-40 w-full max-w-md -translate-x-1/2 bg-background shadow-[0_-2px_12px_rgba(0,0,0,.1)]">
          <div className="flex items-center gap-1.5 bg-brand-soft px-4 py-2">
            <span className="flex items-center gap-1.5 text-[11px] font-medium text-destructive">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 12v10H4V12" />
                <path d="M22 7H2v5h20V7z" />
                <path d="M12 22V7" />
                <path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z" />
                <path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z" />
              </svg>
              Você está economizando <strong>{currency(discount)}</strong> neste pedido
            </span>
          </div>
          <div className="flex items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Total ({itemsLabel})</p>
              <p className="text-[19px] font-extrabold leading-tight">{currency(total)}</p>
            </div>
            <button
              onClick={() => void finalizarCompra()}
              disabled={processing}
              className="shrink-0 rounded-full bg-brand px-7 py-3.5 text-[15px] font-bold text-brand-foreground disabled:opacity-70"
            >
              {processing ? "Processando..." : "Fazer pedido"}
            </button>
          </div>
          <div className="border-t border-muted px-4 py-1.5">
            <p className="text-center text-[11px] font-semibold text-countdown">
              {coupon ? `O cupom expira em ${coupon}` : "O cupom expirou"}
            </p>
          </div>
        </footer>
      </div>

      {/* AVISO FIXO: preencher endereço (não pode ser dispensado) */}
      {avisoEndereco && !saved && !placed && !addressOpen && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/55 px-6">
          <div className="w-full max-w-sm rounded-2xl bg-background p-6 text-center shadow-2xl">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-teal-soft text-teal-strong">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
            </div>
            <h2 className="mt-4 text-[17px] font-bold leading-snug">
              Preencha agora as informações do seu endereço para receber a sua compra
            </h2>
            <p className="mt-2 text-[13px] text-muted-foreground">
              Leva menos de 1 minuto e é só preencher uma vez.
            </p>
            <button
              onClick={() => {
                setAvisoEndereco(false);
                passo("Etapa:aviso_endereco_clicado");
                passo("Etapa:endereco_aberto");
                setAddressOpen(true);
              }}
              className="mt-5 w-full rounded-full bg-success py-3.5 text-[15px] font-bold text-white shadow-lg"
            >
              Preencher endereço
            </button>
          </div>
        </div>
      )}

      {/* TELA DE ENDEREÇO */}
      {addressOpen && (
        <div role="dialog" aria-modal="true" aria-label="Endereço de envio" className="fixed inset-0 z-[300] bg-page">
          <div className="mx-auto flex h-full max-w-md flex-col">
            <div className="flex h-12 shrink-0 items-center border-b border-muted bg-background px-4">
              <button
                aria-label="Fechar"
                onClick={() => setAddressOpen(false)}
                className="py-2 pr-2"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <h2 className="mr-7 flex-1 text-center text-[15px] font-bold">
                Adicionar o novo endereço
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto pb-5">
              <div className="px-4 pb-1.5 pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Informações de contato
                </p>
              </div>
              <div className="bg-background">
                <Field
                  id="nome"
                  label="Nome completo"
                  placeholder="Ex.: Maria Silva"
                  value={form.nome}
                  error={errors.nome}
                  onChange={(v) => setField("nome", v)}
                  onBlur={() => blurField("nome")}
                />
                <div className="border-b border-muted px-4 py-3">
                  <FieldLabel htmlFor="telefone">Número de telefone (WhatsApp)</FieldLabel>
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 text-sm font-medium">BR +55</span>
                    <span className="h-5 w-px shrink-0 bg-border" />
                    <input
                      id="telefone"
                      type="tel"
                      inputMode="numeric"
                      placeholder="Ex.: (11) 98765-4321"
                      className="w-full border-0 bg-transparent p-0 py-2 text-[15px] outline-none placeholder:text-muted-foreground/80"
                      value={form.telefone}
                      onChange={(e) => setField("telefone", maskTelefone(e.target.value))}
                      onBlur={() => blurField("telefone")}
                    />
                  </div>
                  {errors.telefone && (
                    <small className="mt-1 block text-[11px] font-medium text-destructive">{errors.telefone}</small>
                  )}
                </div>
                <Field
                  id="email"
                  type="email"
                  label="E-mail"
                  placeholder="Ex.: maria@gmail.com"
                  value={form.email}
                  error={errors.email}
                  onChange={(v) => setField("email", v)}
                  onBlur={() => blurField("email")}
                  last
                />
              </div>

              <div className="px-4 pb-1.5 pt-3">
                <p className="text-xs font-medium text-muted-foreground">
                  Informações de endereço
                </p>
              </div>
              <div className="bg-background">
                <div className="border-b border-muted px-4 py-3">
                  <FieldLabel htmlFor="cep">CEP</FieldLabel>
                  <input
                    id="cep"
                    inputMode="numeric"
                    maxLength={9}
                    placeholder="Ex.: 01001-000"
                    className={ttkInput}
                    value={form.cep}
                    onChange={(e) => {
                      const masked = maskCep(e.target.value);
                      setField("cep", masked);
                      void lookupCep(masked);
                    }}
                    onBlur={() => {
                      blurField("cep");
                      void lookupCep(form.cep);
                    }}
                  />
                  {cepMsg && (
                    <small
                      className={`mt-1 block text-[11px] ${
                        cepMsg.kind === "ok"
                          ? "text-success"
                          : cepMsg.kind === "error"
                            ? "text-destructive"
                            : "text-muted-foreground"
                      }`}
                    >
                      {cepMsg.text}
                    </small>
                  )}
                  {errors.cep && (
                    <small className="mt-1 block text-[11px] font-medium text-destructive">{errors.cep}</small>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-4 border-b border-muted px-4 py-3">
                  <div>
                    <FieldLabel htmlFor="estado">Estado / UF</FieldLabel>
                    <input
                      id="estado"
                      maxLength={2}
                      placeholder="Ex.: SP"
                      className={`${ttkInput} uppercase`}
                      value={form.estado}
                      onChange={(e) => setField("estado", e.target.value.toUpperCase())}
                      onBlur={() => blurField("estado")}
                    />
                    {errors.estado && (
                      <small className="block text-[11px] font-medium text-destructive">{errors.estado}</small>
                    )}
                  </div>
                  <div>
                    <FieldLabel htmlFor="cidade">Cidade</FieldLabel>
                    <input
                      id="cidade"
                      placeholder="Ex.: São Paulo"
                      className={ttkInput}
                      value={form.cidade}
                      onChange={(e) => setField("cidade", e.target.value)}
                      onBlur={() => blurField("cidade")}
                    />
                    {errors.cidade && (
                      <small className="block text-[11px] font-medium text-destructive">{errors.cidade}</small>
                    )}
                  </div>
                </div>
                <Field
                  id="bairro"
                  label="Bairro / Distrito"
                  placeholder="Ex.: Centro"
                  value={form.bairro}
                  error={errors.bairro}
                  onChange={(v) => setField("bairro", v)}
                  onBlur={() => blurField("bairro")}
                />
                <Field
                  id="endereco"
                  label="Endereço (rua, avenida...)"
                  placeholder="Ex.: Rua das Flores"
                  value={form.endereco}
                  error={errors.endereco}
                  onChange={(v) => setField("endereco", v)}
                  onBlur={() => blurField("endereco")}
                />
                <Field
                  id="numero"
                  label="Número da residência"
                  placeholder={'Ex.: 123 — escreva "s/n" se não tiver'}
                  value={form.numero}
                  error={errors.numero}
                  onChange={(v) => setField("numero", v)}
                  onBlur={() => blurField("numero")}
                />
                <Field
                  id="complemento"
                  label="Complemento (opcional)"
                  placeholder="Ex.: Apto 42, Bloco B"
                  value={form.complemento}
                  onChange={(v) => setField("complemento", v)}
                  last
                />
              </div>

              <div className="px-4 pb-1.5 pt-3">
                <p className="text-xs font-medium text-muted-foreground">Informações fiscais</p>
              </div>
              <div className="bg-background">
                <div className="border-b border-muted px-4 py-3">
                  <FieldLabel htmlFor="cpf">CPF / CNPJ</FieldLabel>
                  <input
                    id="cpf"
                    inputMode="numeric"
                    maxLength={18}
                    placeholder="Ex.: 123.456.789-09"
                    className={ttkInput}
                    value={form.cpf}
                    onChange={(e) => setField("cpf", maskCpfCnpj(e.target.value))}
                    onBlur={() => blurField("cpf")}
                  />
                  {errors.cpf && (
                    <small className="block text-[11px] font-medium text-destructive">{errors.cpf}</small>
                  )}
                </div>
                <div className="px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Necessário para gerar o Pix.
                  </p>
                </div>
              </div>

              <p className="px-6 py-4 text-center text-xs leading-relaxed text-muted-foreground">
                Leia a <strong>Política de privacidade</strong> para saber mais sobre como usamos
                suas informações pessoais.
              </p>
            </div>

            <div className="shrink-0 bg-background px-4 pb-7 pt-3 shadow-[0_-2px_12px_rgba(0,0,0,.08)]">
              <button
                onClick={salvarEndereco}
                className="w-full rounded-full bg-brand py-4 text-base font-bold text-brand-foreground"
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL CARTÃO INDISPONÍVEL */}
      {cardModal && (
        <>
          <button
            aria-label="Fechar"
            onClick={() => setCardModal(false)}
            className="fixed inset-0 z-[200] bg-foreground/45"
          />
          <div className="fixed bottom-0 left-1/2 z-[201] w-full max-w-md -translate-x-1/2 rounded-t-[20px] bg-background px-5 pb-9 pt-6">
            <div className="mx-auto mb-5 h-1 w-9 rounded-full bg-border" />
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="grid h-[52px] w-[52px] place-items-center rounded-full bg-brand-soft text-brand">
                <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>
              <p className="text-base font-bold">Cartão indisponível</p>
              <p className="text-[13px] leading-relaxed text-muted-foreground">
                Esta promoção é válida
                <br />
                apenas para pagamento via <strong className="text-pix-text">Pix</strong>.
              </p>
              <button
                onClick={() => setCardModal(false)}
                className="mt-2 w-full rounded-full bg-brand py-3.5 text-[15px] font-bold text-brand-foreground"
              >
                Entendido, usar Pix
              </button>
            </div>
          </div>
        </>
      )}

      {/* TOAST */}
      {infoOpen && <StoreInfoDialog title={infoOpen} onClose={() => setInfoOpen(null)} />}
      {toast && (
        <div role="status" className="fixed left-1/2 top-1/2 z-[9999] inline-flex min-w-[240px] max-w-[90vw] -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-[14px] bg-toast px-5 py-4 text-toast-foreground shadow-lg">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M8 12l3 3 5-5" />
          </svg>
          <span className="text-sm">{toast}</span>
        </div>
      )}
    </div>
  );
}

function Field({
  id,
  type = "text",
  label,
  placeholder,
  value,
  error,
  onChange,
  onBlur,
  last,
  inputMode,
  maxLength,
}: {
  id: FieldId;
  type?: string;
  label: string;
  placeholder: string;
  value: string;
  error?: string | undefined;
  onChange: (v: string) => void;
  onBlur?: () => void;
  last?: boolean;
  inputMode?: "numeric";
  maxLength?: number;
}) {
  return (
    <div className={`px-4 py-3 ${last ? "" : "border-b border-muted"}`}>
      <label htmlFor={id} className="mb-1 block text-[12px] font-semibold text-foreground">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        autoComplete={({ nome: "name", email: "email", endereco: "address-line1", numero: "address-line2", bairro: "address-level3", complemento: "address-line2" } as Partial<Record<FieldId, string>>)[id]}
        type={type}
        inputMode={inputMode}
        maxLength={maxLength}
        placeholder={placeholder}
        className={ttkInput}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
      />
      {error && <small id={`${id}-error`} role="alert" className="mt-1 block text-[11px] font-medium text-destructive">{error}</small>}
    </div>
  );
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label htmlFor={htmlFor} className="mb-1 block text-[12px] font-semibold text-foreground">
      {children}
    </label>
  );
}

/* ── Tela de Pix estilo TikTok Shop (checkout02) ───────────── */
function PixTikTokScreen({
  total, pixCode, pixImage, pixAviso, copiado, onCopy, orderId, items,
}: {
  total: number; pixCode: string | null; pixImage: string | null; pixAviso: string | null; copiado: boolean;
  onCopy: () => void; orderId: string | null;
  items: { id: string; title: string; quantity: number; price: number }[];
}) {
  const [deadline] = useState(() => Date.now() + 24 * 60 * 60 * 1000);
  const [now, setNow] = useState(() => Date.now());
  const [showOrder, setShowOrder] = useState(false);
  const [showPixCode, setShowPixCode] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, Math.floor((deadline - now) / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const timer = `${pad(Math.floor(left / 3600))}:${pad(Math.floor((left % 3600) / 60))}:${pad(left % 60)}`;
  const prazo = new Date(deadline).toLocaleString("pt-BR", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  }).replace(/ de (\d{4}),?/, " de $1,");

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <div className="absolute inset-x-0 top-0 h-[360px]" style={{ background: "var(--tts-header-gradient)" }} />
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col px-4 pb-6">
        <header className="relative flex h-14 items-center justify-center">
          <Link to="/loja" aria-label="Voltar" className="absolute left-0 grid h-10 w-10 place-items-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </Link>
          <h1 className="text-[17px] font-bold">Código do pagamento</h1>
        </header>

        <div className="mt-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-[22px] font-extrabold leading-tight">Aguardando o pagamento</p>
            <p className="text-[22px] font-extrabold leading-tight">{currency(total)}</p>
          </div>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-tts-clock text-background">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 6v6l4 3" /></svg>
          </span>
        </div>
        <p className="mt-4 flex items-center gap-2 text-[14px] text-muted-foreground">
          Vence em
          <span className="inline-flex items-center gap-1 rounded bg-tts-timer px-1.5 py-0.5 text-[13px] font-semibold text-background">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.4l3 1.8-.8 1.3-3.7-2.2V7h1.5v5.4z" /></svg>
            {timer}
          </span>
        </p>
        <p className="mt-2 text-[14px] text-muted-foreground">
          Prazo <span className="font-medium text-foreground">{prazo}</span>
        </p>

        <div className="mt-5 rounded-xl bg-background p-4 shadow-[0_2px_12px_rgba(0,0,0,.08)]">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-9 place-items-center rounded border border-border">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="var(--pix-logo)"><path d="M12 2l4.2 4.2-4.2 4.2-4.2-4.2zM2 12l4.2-4.2 4.2 4.2-4.2 4.2zm11.6 0l4.2-4.2L22 12l-4.2 4.2zM12 13.6l4.2 4.2L12 22l-4.2-4.2z" /></svg>
            </span>
            <span className="text-[15px] font-medium">Pix</span>
          </div>
          {pixCode ? (
            <>
              <div className="mt-5 text-center">
                <p className="text-[15px] font-semibold">Escaneie o QR Code para pagar</p>
                <p className="mt-1 text-[12px] leading-snug text-muted-foreground">
                  Abra o app do seu banco, escolha Pix e aponte a câmera para o código.
                </p>
                <div className="mx-auto mt-4 grid h-[236px] w-[236px] max-w-full place-items-center rounded-xl border border-border bg-background p-3">
                  {pixImage ? (
                    <img
                      src={pixImage}
                      alt="QR Code do Pix para pagar o pedido"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <p className="text-[12px] text-muted-foreground" role="status">Gerando o QR Code...</p>
                  )}
                </div>
              </div>

              <div className="my-5 flex items-center gap-3" aria-hidden="true">
                <span className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">ou</span>
                <span className="h-px flex-1 bg-border" />
              </div>

              <p className="text-center text-[13px] font-semibold">Prefere copiar e colar?</p>
              <button
                type="button"
                onClick={onCopy}
                className={`mt-3 flex w-full items-center justify-center gap-2 rounded-md py-3 text-[16px] font-semibold ${
                  copiado ? "bg-pix-copied text-pix-copied-foreground" : "bg-pix-copy text-pix-copy-foreground"
                }`}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2" /></svg>
                {copiado ? "Código copiado!" : "Copiar código Pix"}
              </button>
              <p className="mt-2 text-center text-[12px] leading-snug text-muted-foreground">
                No banco, escolha <strong className="font-semibold text-foreground">Pix copia e cola</strong> e cole o código copiado.
              </p>

              <button
                type="button"
                onClick={() => setShowPixCode((value) => !value)}
                aria-expanded={showPixCode}
                aria-controls="pix-copy-code"
                className="mx-auto mt-4 flex items-center gap-1.5 py-1 text-[12px] font-medium text-muted-foreground underline underline-offset-4"
              >
                {showPixCode ? "Ocultar código Pix" : "Ver código Pix"}
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={showPixCode ? "rotate-180" : ""}><path d="m6 9 6 6 6-6" /></svg>
              </button>
              {showPixCode && (
                <p id="pix-copy-code" className="mt-3 max-h-28 overflow-y-auto break-all rounded-lg bg-page p-3 text-left text-[11px] leading-relaxed text-muted-foreground select-text">
                  {pixCode}
                </p>
              )}
            </>
          ) : (
            <p className="mt-5 text-[13px] text-muted-foreground">{pixAviso ?? "Gerando o código Pix..."}</p>
          )}
        </div>
        {pixCode && pixAviso && <p className="mt-3 text-[12px] text-muted-foreground">{pixAviso}</p>}

        <p className="mt-5 text-[12px] leading-snug">
          Para acessar esta página novamente, abra o link do pedido enviado por e-mail. A confirmação é automática — deixe esta tela aberta após pagar.
        </p>

        <h2 className="mt-10 text-[19px] font-extrabold">Como fazer pagamentos com Pix?</h2>
        <p className="mt-2 text-[14px] leading-snug">
          Copie o código de pagamento acima, selecione Pix no seu app de internet ou de banco e cole o código.
        </p>

        {showOrder && (
          <div className="mt-6 rounded-xl border border-border p-4">
            <p className="text-[13px] font-bold">Itens do pedido{orderId ? ` · ${orderId.slice(0, 8).toUpperCase()}` : ""}</p>
            <ul className="mt-2 space-y-1">
              {items.map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-[12px]">
                  <span className="min-w-0 flex-1 truncate text-muted-foreground">{item.title} × {item.quantity}</span>
                  <span className="font-semibold">{currency(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowOrder((v) => !v)}
          className="mt-auto w-full rounded-md bg-muted py-3 text-[16px] font-medium"
          style={{ marginTop: showOrder ? "1.5rem" : undefined }}
        >
          {showOrder ? "Ocultar pedido" : "Ver pedido"}
        </button>
      </div>
    </div>
  );
}
