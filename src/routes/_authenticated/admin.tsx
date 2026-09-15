import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel da loja | Creamy Skincare" },
      { name: "description", content: "Visitantes online, Pix gerados, pagamentos e serviços de Pix da loja." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel da loja" },
      { property: "og:description", content: "Acompanhe visitantes, Pix gerados e pagamentos." },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const sair = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  const tabs = [
    { to: "/admin", label: "Visão geral" },
    { to: "/admin/pagamentos", label: "Checkout e Pix" },
    { to: "/admin/api", label: "API de pagamentos" },
    { to: "/admin/emails", label: "E-mails e rastreio" },
  ] as const;

  return (
    <div className="dark admin-night admin-texture min-h-screen text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-base font-bold tracking-tight">Painel da loja</h1>
            <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-brand" />
              Atualiza automaticamente
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="rounded-full border border-border px-3 py-1.5 text-[12px] font-semibold text-foreground/90 hover:bg-muted"
            >
              Ver loja
            </Link>
            <button
              type="button"
              onClick={() => void sair()}
              className="rounded-full bg-muted px-3 py-1.5 text-[12px] font-semibold hover:bg-muted/70"
            >
              Sair
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 no-scrollbar">
          {tabs.map((tab) => {
            const active = pathname === tab.to;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={`whitespace-nowrap border-b-2 px-3 pb-2 pt-1 text-[13px] font-semibold transition-colors ${
                  active ? "border-brand text-brand" : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5">
        <Outlet />
      </main>
    </div>
  );
}
