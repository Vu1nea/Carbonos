import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Leaf } from "lucide-react";

export function AuthShell({ title, subtitle, children, footer }: { title: string; subtitle?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="min-h-screen hero-bg grid lg:grid-cols-2">
      <div className="hidden lg:flex flex-col justify-between p-10 relative overflow-hidden">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid place-items-center h-9 w-9 rounded-xl bg-bark text-cream shadow-soft">
            <Leaf className="h-5 w-5 text-sage animate-leaf-drift" />
          </span>
          <span className="text-display text-xl font-semibold text-bark">CarbonOS</span>
        </Link>
        <div className="max-w-md">
          <blockquote className="text-display text-3xl leading-tight text-bark">
            “I'm calling on every major AI company to publicly disclose the full environmental impact of its systems – as a matter of transparency.""
          </blockquote>
          <div className="mt-4 text-sm text-bark/70">António Guterres, UN Secretary-General</div>
        </div>
        <div className="text-xs text-bark/50">© 2026 CarbonOS · Rooted in real numbers</div>
        <div className="pointer-events-none absolute -bottom-20 -right-20 h-96 w-96 rounded-full bg-sage/40 blur-3xl" />
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10 bg-card">
        <div className="w-full max-w-sm">
          <Link to="/" className="lg:hidden mb-8 flex items-center gap-2">
            <span className="grid place-items-center h-8 w-8 rounded-lg bg-bark text-cream"><Leaf className="h-4 w-4 text-sage" /></span>
            <span className="text-display text-lg font-semibold">CarbonOS</span>
          </Link>
          <h1 className="text-display text-3xl">{title}</h1>
          {subtitle && <p className="text-muted-foreground mt-2 text-sm">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

export function Field({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
      <input {...props}
        className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sage" />
    </label>
  );
}

export function PrimaryButton({ children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...p}
      className="w-full rounded-lg bg-bark text-cream py-2.5 text-sm font-medium hover:bg-bark/90 transition-colors shadow-soft">
      {children}
    </button>
  );
}
