import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/settings/org")({
  head: () => ({ meta: [{ title: "Organization — CarbonOS Settings" }] }),
  component: OrgSettings,
});

function OrgSettings() {
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h2 className="text-display text-2xl mb-1">Organization</h2>
        <p className="text-sm text-muted-foreground">Public profile for your workspace.</p>
        <div className="mt-5 rounded-2xl bg-card border border-border p-5 shadow-soft space-y-4">
          <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Organization name</span>
            <input defaultValue="Acme AI" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sage" /></label>
          <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Slug</span>
            <input defaultValue="acme-ai" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-sage" /></label>
          <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Reporting timezone</span>
            <select className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"><option>UTC</option><option>America/Los_Angeles</option><option>Europe/Berlin</option></select></label>
          <button className="rounded-lg bg-bark text-cream px-4 py-2 text-sm hover:bg-bark/90">Save changes</button>
        </div>
      </div>

      <div className="rounded-2xl border border-danger/30 bg-danger/5 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-display text-lg text-bark">Danger zone</h3>
            <p className="text-sm text-muted-foreground mt-1">Reset all demo data to factory state. This cannot be undone.</p>
            <button onClick={() => setConfirm(true)} className="mt-3 rounded-lg bg-danger text-cream px-4 py-2 text-sm hover:opacity-90">Reset demo data</button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-bark/40 backdrop-blur-sm p-4" onClick={() => setConfirm(false)}>
            <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-card border border-border shadow-lift p-6">
              <h3 className="text-display text-xl">Are you sure?</h3>
              <p className="text-sm text-muted-foreground mt-2">All events, budgets, and users will be reset to defaults.</p>
              <div className="mt-5 flex gap-2 justify-end">
                <button onClick={() => setConfirm(false)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">Cancel</button>
                <button onClick={() => setConfirm(false)} className="rounded-lg bg-danger text-cream px-4 py-2 text-sm">Yes, reset everything</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
