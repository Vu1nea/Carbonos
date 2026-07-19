import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Users } from "lucide-react";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({ meta: [{ title: "You've been invited — CarbonOS" }] }),
  component: InvitePage,
});

function InvitePage() {
  const { session, user, loading, updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const accept = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // The invite link establishes a session (detectSessionInUrl); the user
      // just needs to set a password to finish activating the account.
      await updatePassword(password);
      navigate({ to: "/dashboard" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not accept the invite.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="You're invited" subtitle="Join a team on CarbonOS.">
      <div className="rounded-2xl border border-border bg-secondary/40 p-5 flex items-start gap-4">
        <div className="grid place-items-center h-11 w-11 rounded-xl bg-bark text-cream">
          <Users className="h-5 w-5 text-sage" />
        </div>
        <div>
          <div className="text-sm text-muted-foreground">
            Set a password to activate your account
          </div>
          {user?.email && <div className="text-display text-lg">{user.email}</div>}
        </div>
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-muted-foreground">Checking your invite…</p>
      ) : session ? (
        <form className="mt-6 space-y-4" onSubmit={accept}>
          <Field
            label="Choose a password"
            type="password"
            placeholder="••••••••"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-xs text-danger">{error}</p>}
          <PrimaryButton type="submit" disabled={busy}>
            {busy ? "Activating…" : "Accept invite"}
          </PrimaryButton>
        </form>
      ) : (
        <div className="mt-6 rounded-xl border border-border bg-muted/30 p-4 text-sm text-muted-foreground">
          This invite link is invalid or has expired. Ask an admin to resend it, or{" "}
          <Link to="/login" className="text-bark underline underline-offset-2">
            sign in
          </Link>
          .
        </div>
      )}
    </AuthShell>
  );
}
