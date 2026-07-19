import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your workspace — CarbonOS" },
      { name: "description", content: "Start tracking your AI carbon footprint in minutes." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const { needsConfirmation } = await signUp(email, password);
      if (needsConfirmation) setConfirmSent(true);
      else navigate({ to: "/onboarding" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign up failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your workspace"
      subtitle="Your first sign-up creates a new organization."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="text-bark font-medium underline underline-offset-2">
            Sign in
          </Link>
        </>
      }
    >
      {confirmSent ? (
        <div className="rounded-xl bg-sage-pale/60 border border-sage/40 p-5 flex gap-3">
          <CheckCircle2 className="h-5 w-5 text-bark shrink-0 mt-0.5" />
          <div className="text-sm text-bark">
            Check <b>{email}</b> to confirm your account, then sign in.
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Field
            label="Work email"
            type="email"
            placeholder="you@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field
            label="Password"
            type="password"
            placeholder="At least 8 characters"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Creating…" : "Create account"}
          </PrimaryButton>
          <p className="text-xs text-muted-foreground">
            By continuing you agree to our terms and privacy policy.
          </p>
        </form>
      )}
    </AuthShell>
  );
}
