import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Leaf, Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

function FullScreenLoading() {
  return (
    <div className="min-h-screen grid place-items-center bg-background text-muted-foreground">
      <div className="flex flex-col items-center gap-3">
        <span className="grid place-items-center h-11 w-11 rounded-2xl bg-sage/30 text-bark">
          <Leaf className="h-5 w-5" />
        </span>
        <Loader2 className="h-5 w-5 animate-spin text-sage" />
      </div>
    </div>
  );
}

/**
 * Client-side route guard. Auth lives in the browser (Supabase session), so we
 * gate on hydration: render a loader until auth resolves, then redirect if the
 * requirements aren't met.
 */
export function RequireAuth({
  children,
  requireAdmin = false,
}: {
  children: ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/login" });
    else if (requireAdmin && user.role !== "admin") navigate({ to: "/dashboard" });
  }, [loading, user, requireAdmin, navigate]);

  if (loading || !user) return <FullScreenLoading />;

  if (requireAdmin && user.role !== "admin") {
    return (
      <div className="min-h-screen grid place-items-center bg-background px-4">
        <div className="max-w-sm text-center">
          <ShieldAlert className="h-8 w-8 text-danger mx-auto" />
          <h1 className="mt-3 text-lg font-semibold">Admins only</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            You don't have access to this area. Redirecting…
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
