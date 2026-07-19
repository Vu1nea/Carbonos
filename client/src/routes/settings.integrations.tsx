import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, Plus } from "lucide-react";

export const Route = createFileRoute("/settings/integrations")({
  head: () => ({ meta: [{ title: "Integrations — CarbonOS Settings" }] }),
  component: IntegrationsSettings,
});

const integrations = [
  { name: "Slack", desc: "Post budget alerts to a channel.", status: "connected", meta: "#ai-emissions" },
  { name: "GitHub", desc: "Attribute events to PRs and repos.", status: "connected", meta: "acme-ai/*" },
  { name: "PagerDuty", desc: "Page on hard-cap breach.", status: "available" },
  { name: "Datadog", desc: "Forward Green Score as a metric.", status: "available" },
  { name: "Notion", desc: "Auto-publish monthly CSRD report.", status: "available" },
];

function IntegrationsSettings() {
  return (
    <div>
      <h2 className="text-display text-2xl mb-1">Integrations</h2>
      <p className="text-sm text-muted-foreground">Wire CarbonOS into the tools your team already uses.</p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {integrations.map((i, idx) => (
          <motion.div key={i.name}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.05 }}
            whileHover={{ y: -2 }}
            className="rounded-2xl bg-card border border-border p-5 shadow-soft flex items-start gap-4">
            <div className="h-11 w-11 rounded-xl bg-sage-pale grid place-items-center text-bark font-display text-lg">{i.name[0]}</div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="text-display text-lg">{i.name}</h3>
                {i.status === "connected" && <span className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded-full bg-leaf/15 text-leaf">Live</span>}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{i.desc}</p>
              {i.meta && <div className="text-xs text-clay font-mono mt-1">{i.meta}</div>}
            </div>
            <button className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs ${i.status === "connected" ? "bg-secondary text-bark" : "bg-bark text-cream"}`}>
              {i.status === "connected" ? <><Check className="h-3.5 w-3.5" /> Connected</> : <><Plus className="h-3.5 w-3.5" /> Connect</>}
            </button>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
