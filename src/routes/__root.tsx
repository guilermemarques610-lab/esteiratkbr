import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { Tracking } from "../components/Tracking";
import { ClarityTracker } from "../components/ClarityTracker";
import { CanonicalHost, CANONICAL_URL, OWN_HOSTS } from "../components/CanonicalHost";
import { NoZoom } from "../components/NoZoom";
import { FunnelTracker } from "../components/FunnelTracker";
import { installEditorPreview, isEditorPreview } from "../lib/editor-preview";
import { useHydrated } from "@tanstack/react-router";
const CartProvider = lazy(() => import("../lib/cart").then((module) => ({ default: module.CartProvider })));
const ProductPage = lazy(() => import("../components/store/ProductPage").then((module) => ({ default: module.ProductPage })));

/**
 * Nunca mostrar 404: qualquer endereço desconhecido abre a loja, para que links
 * de cloaker, encurtador e redirect sempre funcionem.
 */
function NotFoundComponent() {
  return <Suspense fallback={null}><ProductPage /></Suspense>;
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          Não foi possível abrir esta página
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Tente novamente ou volte à loja para continuar.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Tentar novamente
          </button>
          <a
            href="/loja"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Voltar à loja
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover",
      },
      { title: "Lar Achadinhos" },
      { name: "description", content: "Ofertas com frete grátis, devoluções gratuitas e pagamento seguro." },
      { property: "og:title", content: "Lar Achadinhos" },
      { property: "og:description", content: "Ofertas com frete grátis, devoluções gratuitas e pagamento seguro." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@Lovable" },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Epilogue:wght@400;500;600;700&family=Urbanist:wght@600;700;800&display=swap",
      },
    ],
    scripts: [
      {
        // Salto imediato para o domínio oficial (antes de qualquer clique).
        // Roda no <head>, então o visitante nunca fica numa página "morta"
        // servida por proxy de cloaker/encurtador.
        children: `(function(){try{
var CANON=${JSON.stringify(CANONICAL_URL)},OWN=${JSON.stringify(OWN_HOSTS)};
var h=location.hostname.toLowerCase();
var own=h==="localhost"||h==="127.0.0.1"||/\\.lovable\\.app$/.test(h)||/\\.lovableproject\\.com$/.test(h)||OWN.some(function(d){return h===d||h.indexOf("."+d)===h.length-d.length-1});
if(own)return;
var framed=false;try{framed=window.top!==window.self}catch(e){framed=true}
var k="store-canonical-jump",now=Date.now();
try{var last=parseInt(sessionStorage.getItem(k)||"0",10);if(now-last<4000)return;sessionStorage.setItem(k,String(now))}catch(e){}
var t=CANON.replace(/\\/+$/,"")+location.pathname+location.search+location.hash;
if(framed){try{window.top.location.replace(t);return}catch(e){}}
location.replace(t);
}catch(e){}})();`,
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const lightweight = useRouterState({ select: (state) => ["/", "/verificar", "/auth"].includes(state.location.pathname) || state.location.pathname.startsWith("/verificacao") || state.location.pathname.startsWith("/admin") });
  const adminPage = useRouterState({ select: state => state.location.pathname.startsWith("/admin") || state.location.pathname === "/auth" });
  const privateOrderPage = useRouterState({ select: state => ["/confirmacao", "/rastreio", "/acompanhar-pedido"].includes(state.location.pathname) });

  const router = useRouter();
  const hydrated = useHydrated();
  const editorPreview = !hydrated || isEditorPreview();
  useEffect(() => {
    installEditorPreview((to, search) => { void router.navigate({ to, search: search ?? {} } as never); });
  }, [router]);

  return (
    <QueryClientProvider client={queryClient}>
        <CanonicalHost />
        <NoZoom />
        {!privateOrderPage && !editorPreview && <FunnelTracker />}
        {!privateOrderPage && !adminPage && !editorPreview && <Tracking />}
        {!privateOrderPage && !adminPage && !editorPreview && <ClarityTracker />}
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        {lightweight || privateOrderPage ? <Outlet /> : <Suspense fallback={<div role="status" aria-label="Carregando loja" className="min-h-screen bg-background" />}><CartProvider><Outlet /></CartProvider></Suspense>}
    </QueryClientProvider>
  );
}
