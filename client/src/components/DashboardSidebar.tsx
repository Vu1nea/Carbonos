import { Link, useNavigate } from "@tanstack/react-router";
import {
  Leaf,
  LayoutDashboard,
  Users,
  PieChart,
  TrendingUp,
  Wallet,
  Gauge,
  Plug,
  Settings,
  LogOut,
  Moon,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/ui";

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/developers", label: "Developers", icon: Users },
  { to: "/dashboard/use-cases", label: "Use cases", icon: PieChart },
  { to: "/dashboard/trend", label: "Trend", icon: TrendingUp },
  { to: "/dashboard/budgets", label: "Budgets", icon: Wallet },
  { to: "/dashboard/green-score", label: "Green score", icon: Gauge },
  { to: "/dashboard/sources", label: "Sources", icon: Plug },
];

export function DashboardSidebar() {
  const { user } = useCurrentUser();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const handleSignOut = async () => {
    try {
      await signOut();
    } finally {
      navigate({ to: "/login" });
    }
  };
  return (
    <aside className="hidden md:flex w-56 shrink-0 flex-col p-3">
      <div className="flex-1 flex flex-col rounded-3xl bg-card border border-border/60 shadow-soft p-3">
        <Link to="/" className="flex items-center gap-2 px-2 py-2">
          <span className="grid place-items-center h-9 w-9 rounded-2xl bg-sage/30 text-bark animate-leaf-drift">
            <Leaf className="h-4.5 w-4.5" strokeWidth={2.2} />
          </span>
          <span className="text-display text-base font-semibold tracking-tight">CarbonOS</span>
        </Link>
        <nav className="mt-3 flex-1 space-y-0.5">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: !!n.exact }}
              activeProps={{ className: "!bg-secondary !text-bark font-medium" }}
              className="group flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-muted-foreground hover:bg-muted/60 hover:text-bark transition-colors"
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-2 pt-2 border-t border-border/60 space-y-0.5">
          <Link
            to="/settings/team"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-muted-foreground hover:bg-muted/60 hover:text-bark"
          >
            <Settings className="h-4 w-4" /> Settings
          </Link>
          <button className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-muted-foreground hover:bg-muted/60 hover:text-bark">
            <Moon className="h-4 w-4" /> Theme
          </button>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-[13px] text-muted-foreground hover:bg-muted/60 hover:text-bark"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-2xl bg-muted/50 p-2">
          <div className="h-8 w-8 rounded-full bg-sage grid place-items-center text-bark text-xs font-semibold">
            {user ? initials(user.name) : "—"}
          </div>
          <div className="min-w-0">
            <div className="text-xs font-medium truncate">{user?.name ?? "Not signed in"}</div>
            <div className="text-[10px] text-muted-foreground capitalize truncate">
              {user ? `${user.role} · ${user.team}` : "—"}
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
