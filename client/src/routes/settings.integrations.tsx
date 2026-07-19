import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { NotAvailable } from "@/components/states";

export const Route = createFileRoute("/settings/integrations")({
  head: () => ({ meta: [{ title: "Integrations — CarbonOS Settings" }] }),
  component: IntegrationsSettings,
});

// Planned integrations. None are backed by the API yet — rendered as
// "planned", never as connected. Flagged as a backend task.
const planned = [
  { name: "Slack", desc: "Post budget alerts to a channel." },
  { name: "GitHub", desc: "Attribute events to PRs and repos." },
  { name: "PagerDuty", desc: "Page on hard-cap breach." },
  { name: "Datadog", desc: "Forward Green Score as a metric." },
  { name: "Notion", desc: "Auto-publish monthly CSRD report." },
];

function IntegrationsSettings() {
  return (
    <div>
      <h2 className="text-display text-2xl mb-1">Integrations</h2>
      <p className="text-sm text-muted-foreground">
        Wire CarbonOS into the tools your team already uses.
      </p>
      <div className="mt-4">
        <NotAvailable note="Integrations aren't available yet — there's no backend to connect them. The list below is planned scope. Flagged as a backend task." />
      </div>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {planned.map((i, idx) => (
          <motion.div
            key={i.name}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="rounded-2xl bg-card border border-border p-5 shadow-soft flex items-start gap-4 opacity-70"
          >
            <div className="h-11 w-11 rounded-xl bg-muted grid place-items-center text-muted-foreground font-display text-lg">
              {i.name[0]}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-display text-lg">{i.name}</h3>
                <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-muted text-muted-foreground">
                  Planned
                </span>
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{i.desc}</p>
            </div>
            <button
              disabled
              className="shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs bg-muted text-muted-foreground cursor-not-allowed"
            >
              Coming soon
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
