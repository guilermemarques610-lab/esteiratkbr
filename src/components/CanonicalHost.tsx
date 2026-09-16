import { useEffect } from "react";

/**
 * Garante que a loja rode sempre no domínio oficial.
 *
 * Cloakers, encurtadores e painéis de link muitas vezes servem a loja por
 * proxy/iframe no domínio deles. Nesse caso TODOS os cliques (comprar agora,
 * carrinho, checkout, Pix) voltam a passar pelo servidor do intermediário, que
 * limita a quantidade de requisições e devolve erros como "Error 1015 — you are
 * being rate limited" (Cloudflare do domínio do cloaker).
 *
 * A solução: assim que a página abre fora do domínio oficial (ou dentro de um
 * iframe), levamos o navegador para o domínio oficial mantendo caminho e
 * parâmetros (ttclid, utm_*, produto_id...). O clique do anúncio continua indo
 * para o cloaker; só a navegação da loja passa a ser direta.
 */

const CANONICAL =
  (import.meta.env['VITE_CANONICAL_URL'] as string | undefined) ??
  "https://creamy-skincare-oficial.lovable.app";

function isOwnHost(hostname: string) {
  const extras = String(import.meta.env['VITE_EXTRA_HOSTS'] ?? "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host.endsWith(".lovable.app") ||
    host.endsWith(".lovableproject.com") ||
    extras.some((h) => host === h || host.endsWith(`.${h}`))
  );
}

export function CanonicalHost() {
  useEffect(() => {
    try {
      const framed = window.top !== window.self;
      const foreign = !isOwnHost(window.location.hostname);
      if (!framed && !foreign) return;

      // evita qualquer laço de redirecionamento
      const flag = "store-canonical-jump";
      if (window.sessionStorage.getItem(flag)) return;
      window.sessionStorage.setItem(flag, "1");

      const base = CANONICAL.replace(/\/+$/, "");
      const target = `${base}${window.location.pathname}${window.location.search}${window.location.hash}`;

      if (framed) {
        // sai do iframe do cloaker mantendo os parâmetros da campanha
        try {
          window.top!.location.replace(target);
        } catch {
          window.location.replace(target);
        }
      } else {
        window.location.replace(target);
      }
    } catch {
      /* iframe de outro domínio pode bloquear a leitura: seguimos normalmente */
    }
  }, []);

  return null;
}
