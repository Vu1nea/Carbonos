import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Create your workspace — CarbonOS" }, { name: "description", content: "Start tracking your AI carbon footprint in minutes." }] }),
  component: SignupPage,
});

function SignupPage() {
  return (
    <AuthShell title="Create your workspace" subtitle="Your first sign-up creates a new organization."
      footer={<>Already have an account? <Link to="/login" className="text-bark font-medium underline underline-offset-2">Sign in</Link></>}>
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <Field label="Work email" type="email" placeholder="you@company.com" />
        <Field label="Password" type="password" placeholder="At least 12 characters" />
        <Link to="/onboarding"><PrimaryButton>Create account</PrimaryButton></Link>
        <p className="text-xs text-muted-foreground">By continuing you agree to our terms and privacy policy.</p>
      </form>
    </AuthShell>
  );
}
