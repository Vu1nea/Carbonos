import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { ChatWidget } from "@/components/ChatWidget";
import { RequireAuth } from "@/components/guards";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { initials } from "@/lib/ui";
import { Search, Bell, Plus, MessageSquare } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — CarbonOS" },
      { name: "description", content: "Your team's AI emissions, live." },
    ],
  }),
  component: DashboardLayout,
});

function DashboardLayout() {
  return (
    <RequireAuth>
      <DashboardLayoutInner />
    </RequireAuth>
  );
}

function DashboardLayoutInner() {
  const { user } = useCurrentUser();
  return (
    <div className="md:h-screen md:overflow-hidden flex bg-background">
      <DashboardSidebar />
      <div className="flex-1 min-w-0 flex flex-col md:h-screen">
        <header className="flex items-center gap-3 px-4 md:px-6 py-3 shrink-0">
          <div className="flex-1 flex items-center gap-2 max-w-md rounded-full bg-card border border-border/60 px-4 py-2 shadow-soft">
            <Search className="h-4 w-4 text-muted-foreground" />
            <input
              placeholder="Search anything…"
              className="flex-1 bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground"
            />
            <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-muted/60 text-muted-foreground">
              ⌘K
            </kbd>
          </div>
          <button className="inline-flex items-center gap-1.5 rounded-full bg-bark text-cream px-4 py-2 text-sm font-medium hover:bg-bark/90 transition-colors shadow-soft">
            <Plus className="h-3.5 w-3.5" /> Create
          </button>
          <button className="h-10 w-10 grid place-items-center rounded-full bg-card border border-border/60 hover:bg-muted/60 shadow-soft">
            <Bell className="h-4 w-4" />
          </button>
          <button className="h-10 w-10 grid place-items-center rounded-full bg-card border border-border/60 hover:bg-muted/60 shadow-soft">
            <MessageSquare className="h-4 w-4" />
          </button>
          <div className="h-10 w-10 rounded-full bg-sage grid place-items-center text-bark text-xs font-semibold ring-2 ring-card">
            {user ? initials(user.name) : "—"}
          </div>
        </header>
        <main className="flex-1 min-h-0 min-w-0 px-4 md:px-6 pb-4 md:overflow-hidden overflow-y-auto">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
