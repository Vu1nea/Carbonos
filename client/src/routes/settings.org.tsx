import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AlertTriangle, Loader2 } from "lucide-react";
import { useResetDemo } from "@/hooks/api";
import { NotAvailable } from "@/components/states";

export const Route = createFileRoute("/settings/org")({
  head: () => ({ meta: [{ title: "Organization — CarbonOS Settings" }] }),
  component: OrgSettings,
});

function OrgSettings() {
  const [confirm, setConfirm] = useState(false);
  const reset = useResetDemo();

  const doReset = () => {
    reset.mutate(undefined, { onSuccess: () => setConfirm(false) });
  };

  return (
    <div className="max-w-2xl space-y-8">
      <div>
        <h2 className="text-display text-2xl mb-1">Organization</h2>
        <p className="text-sm text-muted-foreground">Public profile for your workspace.</p>
        <div className="mt-3">
          <NotAvailable note="Editing org name / slug / reporting timezone isn't supported yet — the backend has no organization endpoint. Flagged as a backend task." />
        </div>
        <div className="mt-4 rounded-2xl bg-card border border-border p-5 shadow-soft space-y-4 opacity-60 pointer-events-none select-none">
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              Organization name
            </span>
            <input
              disabled
              placeholder="—"
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">Slug</span>
            <input
              disabled
              placeholder="—"
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm font-mono"
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">
              Reporting timezone
            </span>
            <select
              disabled
              className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
            >
              <option>UTC</option>
            </select>
          </label>
        </div>
      </div>

      <div className="rounded-2xl border border-danger/30 bg-danger/5 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-danger shrink-0 mt-0.5" />
          <div className="flex-1">
            <h3 className="text-display text-lg text-bark">Danger zone</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Clear all ingested events. This cannot be undone.
            </p>
            {reset.isSuccess && <p className="text-xs text-leaf mt-2">Events cleared.</p>}
            {reset.isError && (
              <p className="text-xs text-danger mt-2">
                {reset.error instanceof Error ? reset.error.message : "Reset failed."}
              </p>
            )}
            <button
              onClick={() => setConfirm(true)}
              className="mt-3 rounded-lg bg-danger text-cream px-4 py-2 text-sm hover:opacity-90"
            >
              Clear ingested data
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-bark/40 backdrop-blur-sm p-4"
            onClick={() => setConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-card border border-border shadow-lift p-6"
            >
              <h3 className="text-display text-xl">Are you sure?</h3>
              <p className="text-sm text-muted-foreground mt-2">
                All ingested usage events will be cleared. Budgets and users are unaffected.
              </p>
              <div className="mt-5 flex gap-2 justify-end">
                <button
                  onClick={() => setConfirm(false)}
                  className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  onClick={doReset}
                  disabled={reset.isPending}
                  className="rounded-lg bg-danger text-cream px-4 py-2 text-sm inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {reset.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Yes, clear
                  events
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
