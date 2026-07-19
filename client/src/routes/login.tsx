import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "Sign in — CarbonOS" }, { name: "description", content: "Sign in to your CarbonOS workspace." }] }),
  component: LoginPage,
});

function LoginPage() {
  return (
    <AuthShell title="Welcome back" subtitle="Sign in to keep tracking your team's AI footprint."
      footer={<>Don't have an account? <Link to="/signup" className="text-bark font-medium underline underline-offset-2">Sign up</Link></>}>
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <Field label="Email" type="email" placeholder="you@work.com" defaultValue="alice@acme.ai" />
        <div>
          <Field label="Password" type="password" placeholder="••••••••" defaultValue="password" />
          <Link to="/forgot-password" className="mt-1.5 inline-block text-xs text-muted-foreground hover:text-bark">Forgot password?</Link>
        </div>
        <Link to="/dashboard"><PrimaryButton>Sign in</PrimaryButton></Link>
      </form>
    </AuthShell>
  );
}
