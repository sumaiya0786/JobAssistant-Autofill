import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import GoogleSignIn from "@/components/GoogleSignIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, Eye, EyeOff, MousePointerClick, Target, ListChecks, ShieldCheck, ArrowRight } from "lucide-react";

const features = [
  { icon: MousePointerClick, title: "Smart autofill", description: "Complete repetitive application fields in your browser.", color: "bg-emerald-400/10 text-emerald-300" },
  { icon: Target, title: "Resume matching", description: "See how your skills align with a job description.", color: "bg-cyan-400/10 text-cyan-300" },
  { icon: ListChecks, title: "Application tracker", description: "Manage opportunities, interviews, and progress in one place.", color: "bg-violet-400/10 text-violet-300" },
];

export function AuthShell({ children, title, subtitle }) {
  return (
    <main className="auth-shell min-h-screen px-5 py-6 sm:px-10 sm:py-8 lg:px-12">
      <div className="mx-auto flex min-h-[calc(100vh-3rem)] max-w-[1240px] flex-col sm:min-h-[calc(100vh-4rem)]">
        <header className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-400 shadow-lg shadow-emerald-500/20">
            <Sparkles aria-hidden="true" className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="font-display text-xl font-bold text-white">JobAssist</div>
            <div className="text-xs text-slate-400">AI Application Assistant</div>
          </div>
        </header>
        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 xl:gap-24">
          <section className="auth-brand-panel hidden rounded-[28px] border p-8 lg:block xl:p-10">
            <h2 className="font-display max-w-lg text-4xl font-bold leading-[1.14] tracking-tight text-white xl:text-5xl">
              Less time applying.<br />
              <span className="text-emerald-300">More possibilities.</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-slate-400">
              Find the right opportunities, prepare your application, and manage your next career move from one workspace.
            </p>
            <div className="mt-9 space-y-3">
              {features.map(({ icon: Icon, title, description, color }) => (
                <div key={title} className="flex items-center gap-4 rounded-xl border border-white/[0.08] bg-[#0b1927]/80 p-4">
                  <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${color}`}>
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{title}</h3>
                    <p className="mt-1 text-sm leading-snug text-slate-400">{description}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-7 flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-300" />
              You stay in control. JobAssist never submits applications for you.
            </p>
          </section>
          <section aria-labelledby="auth-title" className="auth-form-card mx-auto w-full max-w-[460px] rounded-[24px] border border-white/10 bg-[#0b1927]/90 p-7 shadow-2xl shadow-black/20 sm:p-10">
            <div className="mb-8">
              <h1 id="auth-title" className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">{title}</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-400">{subtitle}</p>
            </div>
            {children}
          </section>
        </div>
      </div>
    </main>
  );
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { data } = await api.post("/auth/login", { email: email.trim(), password }, { timeout: 60000 });
      login(data.token, data.user);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      toast.error(apiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to your JobAssist workspace.">
      <form onSubmit={submit} className="space-y-5" data-testid="login-form">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="auth-input" data-testid="login-email-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <div className="relative">
            <Input id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="auth-input pr-12" data-testid="login-password-input" />
            <button type="button" className="absolute right-0 top-0 h-full px-3 text-slate-400 hover:text-white" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <Button type="submit" disabled={loading} className="auth-submit w-full rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-semibold" data-testid="login-submit-button">
          {loading ? <><Loader2 className="h-4 w-4 animate-spin" /> Signing in…</> : <>Sign in <ArrowRight aria-hidden="true" className="h-4 w-4" /></>}
        </Button>
        <p className="text-sm text-muted-foreground text-center">
          No account?{" "}
          <Link to="/register" className="text-primary font-medium hover:underline" data-testid="go-register-link">
            Create one
          </Link>
        </p>
      </form>
      <GoogleSignIn />
    </AuthShell>
  );
}
