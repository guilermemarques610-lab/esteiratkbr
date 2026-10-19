import { useEffect, useState } from "react";

/**
 * Garante que a loja rode sempre no domínio oficial.
 *
 * Cloakers, encurtadores e painéis de link muitas vezes servem a loja por
 * proxy/iframe no domínio deles. Nesse caso TODOS os cliques (comprar agora,
 * carrinho, checkout, Pix) voltam a passar pelo servidor do intermediário, que
 * limita a quantidade de requisições e devolve erros como "Error 1015" ou
 * "Access Denied".
 *
 * O salto principal acontece num script no <head> (src/routes/__root.tsx), antes
 * de a página aparecer. Este componente é a rede de segurança: se o navegador do
 * app (TikTok, Instagram) bloquear o salto automático, mostramos um botão para o
 * visitante entrar na loja oficial em vez de ficar numa página que não responde.
 */

export const CANONICAL_URL =
  (import.meta.env['VITE_CANONICAL_URL'] as string | undefined) ??
  "https://larachadinhos.lovable.app";

/** Domínios próprios da loja (nunca redirecionar a partir deles). */
export const OWN_HOSTS = ["creamys.online"];

export function isOwnHost(hostname: string) {
  const extras = String(import.meta.env['VITE_EXTRA_HOSTS'] ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
    .concat(OWN_HOSTS);
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".lovable.app") ||
    host.endsWith(".lovableproject.com") ||
    extras.some((h) => host === h || host.endsWith(`.${h}`))
  );
}

function canonicalTarget() {
  const base = CANONICAL_URL.replace(/\/+$/, "");
  return `${base}${window.location.pathname}${window.location.search}${window.location.hash}`;
}

export function CanonicalHost() {
  const [target, setTarget] = useState<string | null>(null);

  useEffect(() => {
    // Só saltamos quando a loja está sendo servida por um domínio que não é
    // nosso (proxy de cloaker/encurtador). Dentro de um iframe do nosso próprio
    // domínio (prévia do editor, por exemplo) nunca redirecionamos — isso fazia
    // a página piscar e travava o login do painel.
    if (isOwnHost(window.location.hostname)) return;

    let framed = false;
    try {
      framed = window.top !== window.self;
    } catch {
      framed = true;
    }


    const url = canonicalTarget();
    // tenta de novo (o script do <head> pode ter sido bloqueado)
    try {
      if (framed) {
        try {
          if (window.top) window.top.location.replace(url);
        } catch {
          window.location.replace(url);
        }
      } else {
        window.location.replace(url);
      }
    } catch {
      /* ignore */
    }
    // se em 1,2s nada aconteceu, oferecemos o link manual
    const timer = window.setTimeout(() => setTarget(url), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  if (!target) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] border-t border-border bg-background px-4 py-3 text-center">
      <p className="text-xs text-muted-foreground">
        Toque para abrir a loja oficial e finalizar sua compra.
      </p>
      <a
        href={target}
        target="_top"
        rel="noopener"
        className="mt-2 inline-block rounded-full bg-brand px-6 py-2.5 text-sm font-bold text-brand-foreground"
      >
        Continuar para a loja
      </a>
    </div>
  );
}
