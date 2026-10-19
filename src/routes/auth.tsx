import { useEffect, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso ao painel | Lar Achadinhos" },
      { name: "description", content: "Entre com seu e-mail e senha para acompanhar as vendas da loja." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Acesso ao painel" },
      { property: "og:description", content: "Área restrita da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin", replace: true });
    });
  }, [navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin + "/admin" },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setInfo("Cadastro criado. Confirme o e-mail que enviamos e depois entre.");
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      }
      void navigate({ to: "/admin", replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Não foi possível continuar.";
      setError(
        message.includes("Invalid login credentials")
          ? "E-mail ou senha incorretos."
          : message.includes("already registered")
            ? "Este e-mail já tem cadastro. Faça login."
            : message,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Painel da loja</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {mode === "login" ? "Entre para ver as vendas em tempo real." : "Crie seu acesso de administrador."}
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3">
        <label className="block text-sm font-medium">
          E-mail
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-[15px] outline-none focus:border-brand"
          />
        </label>
        <label className="block text-sm font-medium">
          Senha
          <input
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-[15px] outline-none focus:border-brand"
          />
        </label>
        {error && <p className="text-[13px] font-medium text-destructive">{error}</p>}
        {info && <p className="text-[13px] font-medium text-foreground">{info}</p>}
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-full bg-brand py-3 text-[15px] font-bold text-brand-foreground transition active:scale-[0.99] disabled:opacity-70"
        >
          {busy ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar acesso"}
        </button>
      </form>
      <button
        type="button"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setError(null);
          setInfo(null);
        }}
        className="mt-4 text-[13px] font-semibold text-brand"
      >
        {mode === "login" ? "Não tenho acesso ainda — criar" : "Já tenho acesso — entrar"}
      </button>
    </main>
  );
}
