import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, PrimaryButton } from "@/components/AuthShell";
import { Users } from "lucide-react";

export const Route = createFileRoute("/invite/$token")({
  head: () => ({ meta: [{ title: "You've been invited — CarbonOS" }] }),
  component: InvitePage,
});

function InvitePage() {
  return (
    <AuthShell title="You're invited" subtitle="Join a team on CarbonOS.">
      <div className="rounded-2xl border border-border bg-secondary/40 p-5 flex items-start gap-4">
        <div className="grid place-items-center h-11 w-11 rounded-xl bg-bark text-cream"><Users className="h-5 w-5 text-sage" /></div>
        <div>
          <div className="text-sm text-muted-foreground">You've been invited to join</div>
          <div className="text-display text-xl">Acme AI</div>
          <div className="text-sm text-clay mt-1">as a <b>Manager</b> on the <b>Backend</b> team.</div>
        </div>
      </div>
      <div className="mt-6">
        <Link to="/dashboard"><PrimaryButton>Accept invite</PrimaryButton></Link>
      </div>
      <p className="mt-3 text-xs text-muted-foreground">This invite was sent to carol@acme.ai and expires in 7 days.</p>
    </AuthShell>
  );
}
