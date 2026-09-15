import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, MapPin, Plus, Shield, X } from "lucide-react";
import { currency, product } from "@/data/products";
import { useCart } from "@/lib/cart";
import ticketImg from "@/assets/ticket.png";
import truckTeal from "@/assets/truck-teal.png";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Resumo do pedido — Minha Loja Oficial" },
      {
        name: "description",
        content:
          "Revise seu pedido, informe o endereço de entrega, escolha o método de envio e finalize o pagamento via Pix.",
      },
      { property: "og:title", content: "Resumo do pedido — Minha Loja Oficial" },
      {
        property: "og:description",
        content: "Endereço, entrega e pagamento via Pix com desconto exclusivo.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

interface Address {
  nome: string;
  telefone: string;
  email: string;
  cep: string;
  estado: string;
  cidade: string;
  bairro: string;
  endereco: string;
  numero: string;
  complemento: string;
  cpf: string;
}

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

const SHIPPING_OPTIONS = [
  { id: "jadlog", titulo: "JadLog", preco: 25.5, dias: 2 },
  { id: "sedex", titulo: "Sedex-Express", preco: 17.5, dias: 4 },
  { id: "correio", titulo: "Correio", preco: 0, dias: 7 },
];

const maskPhone = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10)
    return d.replace(/(\d{0,2})(\d{0,4})(\d{0,4})/, (_, a, b, c) =>
      [a && `(${a}`, a.length === 2 ? ") " : "", b, c && `-${c}`].join(""),
    );
  return d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3");
};

const maskCep = (v: string) => v.replace(/\D/g, "").slice(0, 8).replace(/(\d{5})(\d)/, "$1-$2");

const maskCpf = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/(\d{3})\.(\d{3})\.(\d{3})(\d{1,2})$/, "$1.$2.$3-$4");
};

function useCouponCountdown(seconds: number) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const id = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, []);
  const hh = String(Math.floor(left / 3600)).padStart(2, "0");
  const mm = String(Math.floor((left % 3600) / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

const inputClass =
  "w-full rounded-lg border border-input bg-background px-3 py-3 text-[15px] outline-none placeholder:text-muted-foreground focus:border-ring";

function CheckoutPage() {
  const { items, subtotal, count, clear } = useCart();
  const navigate = useNavigate();
  const coupon = useCouponCountdown(5 * 60 * 60);

  const [address, setAddress] = useState<Address | null>(null);
  const [form, setForm] = useState<Address>(emptyAddress);
  const [addressOpen, setAddressOpen] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState<string | null>(null);
  const [shipping, setShipping] = useState<string | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(true);
  const [cardModal, setCardModal] = useState(false);
  const [placed, setPlaced] = useState(false);

  const originalTotal = useMemo(
    () => items.reduce((acc, i) => acc + i.originalPrice * i.quantity, 0),
    [items],
  );
  const discount = Math.max(0, originalTotal - subtotal);
  const shippingOption = SHIPPING_OPTIONS.find((o) => o.id === shipping) ?? null;
  const shippingCost = shippingOption ? shippingOption.preco : 0;
  const total = subtotal + shippingCost;

  const lookupCep = async (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.length !== 8) return;
    setCepLoading(true);
    setCepError(null);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = (await res.json()) as {
        erro?: boolean;
        uf?: string;
        localidade?: string;
        bairro?: string;
        logradouro?: string;
      };
      if (data.erro) {
        setCepError("CEP não encontrado. Confira o número.");
      } else {
        setForm((f) => ({
          ...f,
          estado: data.uf ?? f.estado,
          cidade: data.localidade ?? f.cidade,
          bairro: data.bairro ?? f.bairro,
          endereco: data.logradouro ?? f.endereco,
        }));
      }
    } catch {
      setCepError("Não foi possível consultar o CEP agora.");
    } finally {
      setCepLoading(false);
    }
  };

  const canSave =
    form.nome.trim() !== "" &&
    form.telefone.replace(/\D/g, "").length >= 10 &&
    form.cep.replace(/\D/g, "").length === 8 &&
    form.estado.trim() !== "" &&
    form.cidade.trim() !== "" &&
    form.endereco.trim() !== "" &&
    form.numero.trim() !== "";

  if (placed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/60 px-4">
        <div className="w-full max-w-md rounded-2xl bg-background p-8 text-center shadow-sm">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-teal-soft">
            <Shield className="h-8 w-8 text-teal-strong" />
          </span>
          <h1 className="mt-4 text-lg font-bold">Pedido realizado!</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Obrigado pela compra. Você receberá as atualizações do pedido por e-mail.
          </p>
          <Link
            to="/"
            className="mt-6 block rounded-full bg-brand py-3 text-sm font-bold text-brand-foreground"
          >
            Voltar à loja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/60">
      <div className="mx-auto max-w-md bg-muted/40 pb-40">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background px-3 py-3">
          <Link to="/carrinho" aria-label="Voltar">
            <ChevronRight className="h-5 w-5 rotate-180" />
          </Link>
          <h1 className="text-base font-bold">Resumo do pedido</h1>
        </header>

        {/* Endereço de envio */}
        <section className="bg-background px-4 py-4">
          <button
            className="flex w-full items-start gap-2.5 text-left"
            onClick={() => setAddressOpen(true)}
          >
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">Endereço de envio</span>
              {address ? (
                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                  {address.nome} · {address.telefone}
                  <br />
                  {address.endereco}, {address.numero}
                  {address.complemento ? ` — ${address.complemento}` : ""}
                  <br />
                  {address.bairro ? `${address.bairro}, ` : ""}
                  {address.cidade} - {address.estado} · {address.cep}
                </span>
              ) : (
                <span className="mt-0.5 flex items-center gap-1 text-xs text-brand">
                  <Plus className="h-3.5 w-3.5" /> Adicionar endereço
                </span>
              )}
            </span>
            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </section>

        <div className="h-[3px] bg-gradient-to-r from-brand via-star to-teal-strong" />

        {/* Itens */}
        <section className="bg-background px-4 py-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold">{product.store.name}</span>
            <span className="ml-auto text-xs text-muted-foreground">Adicionar nota ›</span>
          </div>

          {items.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Seu carrinho está vazio.{" "}
              <Link to="/" className="font-semibold text-brand">
                Voltar à loja
              </Link>
            </p>
          ) : (
            <ul className="mt-3 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex gap-2.5">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-20 w-20 shrink-0 rounded-lg bg-muted object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[13px] leading-snug">{item.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-extrabold text-brand">
                        {currency(item.price)}
                      </span>
                      <img src={ticketImg} alt="" className="h-3.5 w-3.5 object-contain" />
                      <span className="text-[11px] text-muted-foreground line-through">
                        {currency(item.originalPrice)}
                      </span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        x{item.quantity}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex items-center gap-2 border-t border-muted pt-3">
            <img src={ticketImg} alt="" className="h-4 w-4 object-contain" />
            <span className="text-[13px] font-semibold">Desconto da loja</span>
            <span className="ml-auto text-[13px] font-semibold text-brand">
              -{currency(discount)}
            </span>
          </div>
        </section>

        {/* Resumo financeiro */}
        <section className="mt-2.5 bg-background px-4 py-4">
          <button
            className="flex w-full items-center text-left text-sm font-bold"
            onClick={() => setSummaryOpen((v) => !v)}
          >
            Resumo do pedido
            <ChevronDown
              className={`ml-auto h-4 w-4 transition-transform ${summaryOpen ? "rotate-180" : ""}`}
            />
          </button>
          {summaryOpen && (
            <div className="mt-3 space-y-1.5 text-[13px]">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal produto</span>
                <span>{currency(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Preço original</span>
                <span className="text-muted-foreground line-through">
                  {currency(originalTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Desconto</span>
                <span className="text-brand">-{currency(discount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Frete</span>
                <span>
                  {shippingOption
                    ? shippingCost === 0
                      ? "Grátis"
                      : currency(shippingCost)
                    : "A calcular"}
                </span>
              </div>
              <div className="flex items-end justify-between border-t border-muted pt-2">
                <span>
                  <span className="block font-bold">Total</span>
                  <span className="block text-[11px] text-muted-foreground">Impostos inclusos</span>
                </span>
                <span className="text-base font-extrabold text-brand">{currency(total)}</span>
              </div>
            </div>
          )}
        </section>

        {/* Método de entrega */}
        <section className="mt-2.5 bg-background px-4 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <img src={truckTeal} alt="" className="h-4 w-5 object-contain" /> Método de entrega
          </h2>
          {!address ? (
            <p className="mt-2 text-xs text-muted-foreground">
              Preencha o endereço para ver as opções
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {SHIPPING_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left ${
                    shipping === opt.id ? "border-brand bg-brand-soft" : "border-border"
                  }`}
                  onClick={() => setShipping(opt.id)}
                >
                  <span
                    className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${
                      shipping === opt.id ? "border-brand" : "border-border"
                    }`}
                  >
                    {shipping === opt.id && <span className="h-2 w-2 rounded-full bg-brand" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{opt.titulo}</span>
                    <span className="block text-[11px] text-muted-foreground">
                      Entrega em até {opt.dias} dia{opt.dias > 1 ? "s" : ""} úteis
                    </span>
                  </span>
                  <span
                    className={`text-[13px] font-bold ${opt.preco === 0 ? "text-teal-strong" : ""}`}
                  >
                    {opt.preco === 0 ? "Grátis" : currency(opt.preco)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Método de pagamento */}
        <section className="mt-2.5 bg-background px-4 py-4">
          <h2 className="text-sm font-bold">Método de pagamento</h2>
          <div className="mt-3 space-y-2">
            <div className="flex items-center gap-3 rounded-xl border border-brand bg-brand-soft p-3">
              <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 border-brand">
                <span className="h-2 w-2 rounded-full bg-brand" />
              </span>
              <span className="flex-1">
                <span className="block text-[13px] font-semibold">Pix</span>
                <span className="block text-[11px] text-teal-strong">Aprovação imediata</span>
              </span>
            </div>

            <button
              className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left opacity-60"
              onClick={() => setCardModal(true)}
            >
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-border" />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold">Cartão de crédito</span>
                <span className="block text-[11px] text-muted-foreground">
                  Sem juros em até 12 parcelas
                </span>
              </span>
              <span className="flex shrink-0 gap-1 text-[9px] font-bold text-muted-foreground">
                <span className="rounded border border-border px-1 py-0.5">VISA</span>
                <span className="rounded border border-border px-1 py-0.5">elo</span>
                <span className="rounded border border-border px-1 py-0.5">AMEX</span>
              </span>
            </button>

            <button
              className="flex w-full items-center gap-3 rounded-xl border border-border p-3 text-left opacity-60"
              onClick={() => setCardModal(true)}
            >
              <span className="h-4 w-4 shrink-0 rounded-full border-2 border-border" />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold">Boleto Bancário</span>
                <span className="block text-[11px] text-muted-foreground">Até 2 dias úteis</span>
              </span>
            </button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">Ver todos os métodos ›</p>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            Ao continuar, você concorda com os{" "}
            <span className="font-semibold text-foreground">Termos de Serviços</span> e a{" "}
            <span className="font-semibold text-foreground">Política de Privacidade</span>.
          </p>
        </section>

        {/* Footer fixo */}
        <footer className="fixed bottom-0 left-1/2 z-30 w-full max-w-md -translate-x-1/2 border-t border-border bg-background">
          <div className="px-4 py-2.5">
            <p className="text-[11px] text-muted-foreground">
              Você está economizando{" "}
              <span className="font-bold text-brand">{currency(discount)}</span> neste pedido
            </p>
            <div className="mt-1.5 flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-[11px] text-muted-foreground">
                  Total ({count} {count === 1 ? "item" : "itens"})
                </span>
                <span className="block text-[20px] font-extrabold leading-none text-brand">
                  {currency(total)}
                </span>
              </span>
              <button
                className="shrink-0 rounded-full bg-brand px-7 py-3 text-sm font-bold text-brand-foreground disabled:opacity-50"
                disabled={items.length === 0 || !address || !shipping}
                onClick={() => {
                  clear();
                  setPlaced(true);
                  window.scrollTo(0, 0);
                }}
              >
                Fazer pedido
              </button>
            </div>
          </div>
          <div className="bg-brand-soft px-4 py-1.5 text-center text-[11px] font-semibold text-brand">
            O cupom expira em {coupon}
          </div>
        </footer>
      </div>

      {/* Modal endereço */}
      {addressOpen && (
        <div className="fixed inset-0 z-50 bg-background">
          <div className="mx-auto flex h-full max-w-md flex-col">
            <header className="flex items-center gap-2 border-b border-border px-3 py-3">
              <button aria-label="Fechar" onClick={() => setAddressOpen(false)}>
                <X className="h-5 w-5" />
              </button>
              <h2 className="text-base font-bold">Adicionar o novo endereço</h2>
            </header>
            <div className="flex-1 overflow-y-auto px-4 py-4">
              <h3 className="text-[13px] font-bold">Informações de contato</h3>
              <div className="mt-2 space-y-2">
                <input
                  className={inputClass}
                  placeholder="Nome completo"
                  autoComplete="name"
                  value={form.nome}
                  onChange={(e) => setForm({ ...form, nome: e.target.value })}
                />
                <div className="flex items-center gap-2 rounded-lg border border-input px-3">
                  <span className="shrink-0 text-[15px] text-muted-foreground">BR +55</span>
                  <input
                    className="w-full bg-transparent py-3 text-[15px] outline-none"
                    placeholder="Número de telefone"
                    inputMode="numeric"
                    value={form.telefone}
                    onChange={(e) => setForm({ ...form, telefone: maskPhone(e.target.value) })}
                  />
                </div>
                <input
                  className={inputClass}
                  placeholder="E-mail"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <h3 className="mt-5 text-[13px] font-bold">Informações de endereço</h3>
              <div className="mt-2 space-y-2">
                <input
                  className={inputClass}
                  placeholder="CEP / Código postal"
                  inputMode="numeric"
                  value={form.cep}
                  onChange={(e) => {
                    const v = maskCep(e.target.value);
                    setForm({ ...form, cep: v });
                    if (v.replace(/\D/g, "").length === 8) void lookupCep(v);
                  }}
                />
                {cepLoading && (
                  <p className="text-[11px] text-muted-foreground">Buscando endereço…</p>
                )}
                {cepError && <p className="text-[11px] text-brand">{cepError}</p>}
                <div className="grid grid-cols-3 gap-2">
                  <input
                    className={`${inputClass} uppercase`}
                    placeholder="Estado / UF"
                    maxLength={2}
                    value={form.estado}
                    onChange={(e) => setForm({ ...form, estado: e.target.value.toUpperCase() })}
                  />
                  <input
                    className={`${inputClass} col-span-2`}
                    placeholder="Cidade"
                    value={form.cidade}
                    onChange={(e) => setForm({ ...form, cidade: e.target.value })}
                  />
                </div>
                <input
                  className={inputClass}
                  placeholder="Bairro / Distrito"
                  value={form.bairro}
                  onChange={(e) => setForm({ ...form, bairro: e.target.value })}
                />
                <input
                  className={inputClass}
                  placeholder="Endereço"
                  value={form.endereco}
                  onChange={(e) => setForm({ ...form, endereco: e.target.value })}
                />
                <input
                  className={inputClass}
                  placeholder='Nº da residência. Use "s/n" se nenhum'
                  value={form.numero}
                  onChange={(e) => setForm({ ...form, numero: e.target.value })}
                />
                <input
                  className={inputClass}
                  placeholder="Apartamento, bloco, unidade etc. (opcional)"
                  value={form.complemento}
                  onChange={(e) => setForm({ ...form, complemento: e.target.value })}
                />
              </div>

              <h3 className="mt-5 text-[13px] font-bold">Informações fiscais</h3>
              <input
                className={`${inputClass} mt-2`}
                placeholder="CPF / CNPJ"
                inputMode="numeric"
                value={form.cpf}
                onChange={(e) => setForm({ ...form, cpf: maskCpf(e.target.value) })}
              />
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                O CPF será usado para emitir faturas.
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Leia a <span className="font-semibold text-foreground">Política de privacidade</span>{" "}
                para saber mais sobre como usamos suas informações pessoais.
              </p>
            </div>
            <div className="border-t border-border px-4 py-3">
              <button
                className="w-full rounded-full bg-brand py-3.5 text-sm font-bold text-brand-foreground disabled:opacity-50"
                disabled={!canSave}
                onClick={() => {
                  setAddress(form);
                  setAddressOpen(false);
                  setShipping((s) => s ?? "correio");
                }}
              >
                Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal cartão indisponível */}
      {cardModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/50 px-6">
          <div className="w-full max-w-xs rounded-2xl bg-background p-6 text-center">
            <h3 className="text-base font-bold">Cartão indisponível</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
              Esta promoção é válida apenas para pagamento via{" "}
              <span className="font-bold text-brand">Pix</span>.
            </p>
            <button
              className="mt-5 w-full rounded-full bg-brand py-3 text-sm font-bold text-brand-foreground"
              onClick={() => setCardModal(false)}
            >
              Entendido, usar Pix
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
