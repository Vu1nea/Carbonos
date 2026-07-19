import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { ChatWidget } from "@/components/ChatWidget";
import { RequireAuth } from "@/components/guards";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — CarbonOS" }] }),
  component: SettingsLayout,
});

const tabs = [
  { to: "/settings/team", label: "Team" },
  { to: "/settings/org", label: "Organization" },
  { to: "/settings/integrations", label: "Integrations" },
];

function SettingsLayout() {
  return (
    <RequireAuth requireAdmin>
      <SettingsLayoutInner />
    </RequireAuth>
  );
}

function SettingsLayoutInner() {
  return (
    <div className="min-h-screen flex bg-background">
      <DashboardSidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="px-6 md:px-10 pt-8">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Admin</div>
          <h1 className="text-display text-4xl mt-1">Settings</h1>
          <nav className="mt-6 flex gap-1 border-b border-border">
            {tabs.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                activeProps={{ className: "border-bark text-bark" }}
                inactiveProps={{
                  className: "border-transparent text-muted-foreground hover:text-bark",
                }}
                className="px-4 py-2.5 text-sm border-b-2 -mb-px transition-colors"
              >
                {t.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="flex-1 p-6 md:p-10 min-w-0">
          <Outlet />
        </main>
      </div>
      <ChatWidget />
    </div>
  );
}
