import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";
import { CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset password — CarbonOS" }] }),
  component: ForgotPage,
});

function ForgotPage() {
  const [sent, setSent] = useState(false);
  return (
    <AuthShell title={sent ? "Check your inbox" : "Reset your password"}
      subtitle={sent ? "We sent a reset link. It's good for 30 minutes." : "Enter your email and we'll send you a link."}
      footer={<Link to="/login" className="text-bark font-medium underline underline-offset-2">Back to sign in</Link>}>
      {sent ? (
        <div className="rounded-xl bg-sage-pale/60 border border-sage/40 p-5 flex gap-3">
          <CheckCircle2 className="h-5 w-5 text-bark shrink-0 mt-0.5" />
          <div className="text-sm text-bark">If <b>alice@acme.ai</b> exists, a reset email is on its way.</div>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); }}>
          <Field label="Email" type="email" placeholder="you@work.com" required />
          <PrimaryButton>Send reset link</PrimaryButton>
        </form>
      )}
    </AuthShell>
  );
}
