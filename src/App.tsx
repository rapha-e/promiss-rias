import { useEffect, useState, lazy, Suspense, Component } from "react";
import type { FormEvent, ErrorInfo, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { configured, supabase } from "./supabase";
import logo from "./logo.png";

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: string }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: "" };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message || String(error) };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Erro capturado pelo ErrorBoundary:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 40, textAlign: "center", display: "grid", gap: 12, maxWidth: 500, margin: "40px auto" }}>
          <h3 style={{ color: "var(--bad)", margin: 0 }}>Ops, ocorreu um erro ao carregar este módulo</h3>
          <div style={{ fontSize: 13, color: "var(--mut)" }}>{this.state.error}</div>
          <div>
            <button className="btn" type="button" onClick={() => { this.setState({ hasError: false }); window.location.reload(); }}>
              Recarregar Sistema
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const Dashboard = lazy(() => import("./Dashboard"));
const Promissorias = lazy(() => import("./Promissorias"));
const RenegociacaoCobranca = lazy(() => import("./RenegociacaoCobranca"));
const PromessasPagamento = lazy(() => import("./PromessasPagamento"));

function Login() {
  const [usuario, setUsuario] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function go(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    let loginEmail = usuario.trim();
    if (!loginEmail.includes("@")) {
      const u = loginEmail.toLowerCase();
      if (u === "suporte") loginEmail = "suporte@leooticas.com.br";
      else if (u === "leooticas") loginEmail = "leooticas@leooticas.com.br";
      else loginEmail = `${u}@leooticas.com.br`;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: pw });
    if (error) setErr("Usuário/e-mail ou senha inválidos.");
    setBusy(false);
  }
  return (
    <div className="login">
      <form className="card" onSubmit={go}>
        <div style={{ textAlign: "center", marginBottom: 18 }}>
          <img src={logo} alt="LeoÓticas" className="login-logo" />
          <div className="brand">LeoÓticas<i>.</i>fin</div>
          <div className="sub">Promissórias Loja — acesso restrito</div>
        </div>
        <label>Usuário ou E-mail<input type="text" required autoCapitalize="none" autoCorrect="off" value={usuario} onChange={e => setUsuario(e.target.value)} /></label>
        <label>Senha<input type="password" required value={pw} onChange={e => setPw(e.target.value)} /></label>
        <div className="err">{err}</div>
        <button className="btn" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      </form>
    </div>
  );
}

const TABS = [
  ["dashboard", "Dashboard"],
  ["promissorias", "Promissórias"],
  ["renegociacao", "Renegociação & Cobrança"],
  ["promessas", "Agendar Promessa"],
] as const;
type Tab = (typeof TABS)[number][0];

function Shell({ session }: { session: Session }) {
  const [role, setRole] = useState<"user" | "admin">("user");
  const [tab, setTab] = useState<Tab>("dashboard");
  const [visitedTabs, setVisitedTabs] = useState<Record<Tab, boolean>>({
    dashboard: true,
    promissorias: false,
    renegociacao: false,
    promessas: false,
  });
  const isAdmin = role === "admin";
  const navegarPara = (destino: Tab) => {
    setVisitedTabs(prev => (prev[destino] ? prev : { ...prev, [destino]: true }));
    setTab(destino);
  };
  useEffect(() => {
    supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle()
      .then(({ data }) => setRole(data?.role === "admin" ? "admin" : "user"));
  }, [session.user.id]);
  return (
    <>
      <header className="noprint">
        <img src={logo} alt="LeoÓticas" className="header-logo" />
        <div>
          <div className="brand">LeoÓticas<i>.</i>fin</div>
          <div className="sub">Gestão de Promissórias & Crediário</div>
        </div>
        <div className="sp" />
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--soft)", padding: "5px 12px", borderRadius: 99, fontSize: 12 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
            <span style={{ color: "var(--ink)", fontWeight: 600 }}>{session.user.email?.split("@")[0]}</span>
            <span style={{ color: "var(--mut)", fontSize: 11 }}>• {isAdmin ? "administrador" : "operador"}</span>
          </div>
          <button className="btn ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>
      </header>
      <nav className="tabs noprint">
        {TABS.map(([k, l]) => (
          <button key={k} className={tab === k ? "on" : ""} onClick={() => navegarPara(k)}>
            {k === "dashboard" && "📊 "}
            {k === "promissorias" && "📋 "}
            {k === "renegociacao" && "🤝 "}
            {k === "promessas" && "📅 "}
            {l}
          </button>
        ))}
      </nav>
      <main>
        <ErrorBoundary>
          <Suspense fallback={<div style={{ padding: 48, textAlign: "center", color: "var(--mut)", fontSize: 14 }}>Carregando módulo…</div>}>
            {visitedTabs.dashboard && (
              <div style={{ display: tab === "dashboard" ? "block" : "none" }}>
                <Dashboard onNavegarAba={(t) => navegarPara(t as Tab)} />
              </div>
            )}
            {visitedTabs.promissorias && (
              <div style={{ display: tab === "promissorias" ? "block" : "none" }}>
                <Promissorias isAdmin={isAdmin} />
              </div>
            )}
            {visitedTabs.renegociacao && (
              <div style={{ display: tab === "renegociacao" ? "block" : "none" }}>
                <RenegociacaoCobranca />
              </div>
            )}
            {visitedTabs.promessas && (
              <div style={{ display: tab === "promessas" ? "block" : "none" }}>
                <PromessasPagamento />
              </div>
            )}
          </Suspense>
        </ErrorBoundary>
      </main>
    </>
  );
}

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    if (!configured) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (!configured) return <div className="warn">Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY (veja o README).</div>;
  if (session === undefined) return <div className="login">Carregando…</div>;
  return session ? <Shell session={session} /> : <Login />;
}
