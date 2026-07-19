import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";
import { CheckCircle2 } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — CarbonOS" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await resetPassword(email);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send reset email.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={
        sent
          ? "We sent a reset link if that account exists."
          : "Enter your email and we'll send you a link."
      }
      footer={
        <Link to="/login" className="text-bark font-medium underline underline-offset-2">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="rounded-xl bg-sage-pale/60 border border-sage/40 p-5 flex gap-3">
          <CheckCircle2 className="h-5 w-5 text-bark shrink-0 mt-0.5" />
          <div className="text-sm text-bark">
            If <b>{email}</b> exists, a reset email is on its way.
          </div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Field
            label="Email"
            type="email"
            placeholder="you@work.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
