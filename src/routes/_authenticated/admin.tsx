import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Gauge,
  Import,
  LogOut,
  Mail,
  Menu,
  LayoutGrid,
  X,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { StoreLogo } from "@/components/store/StoreLogo";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel da loja | Lar Achadinhos" },
      { name: "description", content: "Visitantes online, Pix gerados, pagamentos e serviços de Pix da loja." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Painel da loja" },
      { property: "og:description", content: "Acompanhe visitantes, Pix gerados e pagamentos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sair = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    void navigate({ to: "/auth", replace: true });
  };

  const tabs = [
    { to: "/admin", label: "Visão geral", icon: Gauge },
    { to: "/admin/pagamentos", label: "Checkout e Pix", icon: CreditCard },
    { to: "/admin/api", label: "API de pagamentos", icon: Zap },
    { to: "/admin/emails", label: "E-mails e rastreio", icon: Mail },
    { to: "/admin/catalogo", label: "Catálogo privado", icon: LayoutGrid },
    { to: "/admin/importar", label: "Importar do TikTok", icon: Import },
  ] as const;

  const currentLabel = tabs.find((tab) => pathname === tab.to)?.label ?? "Painel";

  return (
    <div className="dark admin-night min-h-screen bg-page text-foreground">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-background/70 backdrop-blur-sm lg:hidden"
        />
      )}
      <aside
        className={`admin-sidebar fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-background transition-[width,transform] duration-200 ${
          collapsed ? "lg:w-20" : "lg:w-64"
        } ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}`}
      >
        <div className="flex h-20 items-center justify-between border-b border-border px-5">
          <div className={`flex min-w-0 items-center gap-3 ${collapsed ? "lg:justify-center" : ""}`}>
            <StoreLogo className="size-9" />
            <div className={`min-w-0 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="truncate font-display text-sm font-bold">Lar Achadinhos</p>
              <p className="text-[10px] uppercase text-muted-foreground">Central de operações</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(false)} aria-label="Fechar menu">
            <X className="size-4" />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navegação do painel">
          <p className={`px-3 pb-2 pt-3 text-[10px] font-bold uppercase text-muted-foreground ${collapsed ? "lg:hidden" : ""}`}>
            Gestão
          </p>
          {tabs.map((tab) => {
            const active = pathname === tab.to;
            const Icon = tab.icon;
            return (
              <Link
                key={tab.to}
                to={tab.to}
                title={collapsed ? tab.label : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex h-11 items-center gap-3 rounded-lg px-3 text-[13px] font-semibold transition-colors ${
                  active ? "bg-brand/15 text-brand" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                } ${collapsed ? "lg:justify-center" : ""}`}
              >
                <Icon className="size-4 shrink-0" />
                <span className={collapsed ? "lg:hidden" : ""}>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-border p-3">
          <Link to="/loja" className={`flex h-10 items-center gap-3 rounded-lg px-3 text-[12px] font-semibold text-muted-foreground hover:bg-muted hover:text-foreground ${collapsed ? "lg:justify-center" : ""}`}>
            <ExternalLink className="size-4" /><span className={collapsed ? "lg:hidden" : ""}>Ver loja</span>
          </Link>
          <Button variant="ghost" onClick={() => void sair()} className={`h-10 w-full justify-start gap-3 px-3 text-muted-foreground hover:text-foreground ${collapsed ? "lg:justify-center" : ""}`}>
            <LogOut className="size-4" /><span className={collapsed ? "lg:hidden" : ""}>Sair</span>
          </Button>
        </div>
      </aside>

      <div className={`min-h-screen transition-[padding] duration-200 ${collapsed ? "lg:pl-20" : "lg:pl-64"}`}>
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-border bg-page/90 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Abrir menu"><Menu className="size-5" /></Button>
            <Button variant="ghost" size="icon" className="hidden lg:inline-flex" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expandir menu" : "Recolher menu"}>
              {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
            </Button>
            <div>
              <p className="font-display text-lg font-bold">{currentLabel}</p>
              <p className="hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
                <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-50" /><span className="relative inline-flex size-2 rounded-full bg-success" /></span>
                Dados atualizados automaticamente
              </p>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-[11px] text-muted-foreground sm:flex"><BarChart3 className="size-4" /> Operação em tempo real</div>
        </header>
        <main className={pathname === "/admin/catalogo" ? "mx-auto max-w-[1800px] px-3 py-4 sm:px-4 lg:px-5" : "mx-auto max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
