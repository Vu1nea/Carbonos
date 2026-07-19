import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthShell, Field, PrimaryButton } from "@/components/AuthShell";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "Choose a new password — CarbonOS" }] }),
  component: ResetPage,
});

function ResetPage() {
  return (
    <AuthShell title="Choose a new password" subtitle="Make it long — at least 12 characters."
      footer={<Link to="/login" className="text-bark font-medium underline underline-offset-2">Back to sign in</Link>}>
      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <Field label="New password" type="password" placeholder="••••••••" />
        <Field label="Confirm password" type="password" placeholder="••••••••" />
        <Link to="/login"><PrimaryButton>Update password</PrimaryButton></Link>
      </form>
    </AuthShell>
  );
}
