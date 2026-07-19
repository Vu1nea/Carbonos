import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { ShieldCheck, User, ArrowRight } from "lucide-react";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";
import { useAuth } from "@/hooks/useAuth";
import type { UserRole } from "@/lib/types";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in — CarbonOS" },
      { name: "description", content: "Sign in to your CarbonOS workspace." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { signIn, signInDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enterAs = (role: UserRole) => {
    signInDemo(role);
    navigate({ to: "/dashboard" });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email, password);
      navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Choose how you want to sign in to your CarbonOS workspace."
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/signup" className="text-bark font-medium underline underline-offset-2">
            Sign up
          </Link>
        </>
      }
    >
      {/* Role selection — the hierarchy in action */}
      <div className="space-y-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Continue as
        </span>

        {/* Admin — primary path: org-wide visibility across every developer */}
        <button
          onClick={() => enterAs("admin")}
          className="group w-full flex items-center gap-3 rounded-xl border border-bark/20 bg-bark text-cream px-4 py-3.5 text-left shadow-soft hover:bg-bark/90 transition-colors"
        >
          <span className="grid place-items-center h-10 w-10 rounded-lg bg-sage/20 text-sage shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-semibold">Admin</span>
            <span className="block text-xs text-cream/70">
              See every team &amp; developer, set budgets
            </span>
          </span>
          <ArrowRight className="h-4 w-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
        </button>

        {/* Developer — scoped path */}
        <button
          onClick={() => enterAs("developer")}
          className="group w-full flex items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3.5 text-left hover:bg-secondary transition-colors"
        >
          <span className="grid place-items-center h-10 w-10 rounded-lg bg-bark/5 text-bark shrink-0">
            <User className="h-5 w-5" />
          </span>
          <span className="flex-1">
            <span className="block text-sm font-semibold text-bark">Developer</span>
            <span className="block text-xs text-muted-foreground">
              Track your own AI footprint
            </span>
          </span>
          <ArrowRight className="h-4 w-4 opacity-40 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted-foreground">
        <div className="h-px flex-1 bg-border" />
        or sign in with email
        <div className="h-px flex-1 bg-border" />
      </div>

      <form className="space-y-4" onSubmit={submit}>
        <Field
          label="Email"
          type="email"
          placeholder="you@work.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <div>
          <Field
            label="Password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Link
            to="/forgot-password"
            className="mt-1.5 inline-block text-xs text-muted-foreground hover:text-bark"
          >
            Forgot password?
          </Link>
        </div>
        {error && <p className="text-xs text-danger">{error}</p>}
        <PrimaryButton type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </PrimaryButton>
      </form>
    </AuthShell>
  );
}
