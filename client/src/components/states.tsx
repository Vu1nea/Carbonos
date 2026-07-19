import { AlertTriangle, Inbox, Loader2 } from "lucide-react";

/** Inline loading spinner sized to its container. */
export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="grid place-items-center py-16 text-muted-foreground">
      <Loader2 className="h-6 w-6 animate-spin text-sage" />
      <div className="mt-3 text-sm">{label}</div>
    </div>
  );
}

/** Error state with a retry action. */
export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return (
    <div className="grid place-items-center py-16 text-center">
      <AlertTriangle className="h-6 w-6 text-danger" />
      <div className="mt-3 text-sm font-medium">Couldn't load this data</div>
      <div className="mt-1 text-xs text-muted-foreground max-w-sm">{message}</div>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-4 rounded-lg bg-bark text-cream px-4 py-2 text-sm hover:bg-bark/90"
        >
          Try again
        </button>
      )}
    </div>
  );
}

/** Empty state — no data yet (e.g. no events ingested). */
export function EmptyState({
  title = "No data yet",
  description = "Ingest AI usage to see this populate.",
  icon: Icon = Inbox,
}: {
  title?: string;
  description?: string;
  icon?: typeof Inbox;
}) {
  return (
    <div className="grid place-items-center py-16 text-center">
      <div className="grid place-items-center h-12 w-12 rounded-2xl bg-muted/60 text-muted-foreground">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-3 text-sm font-medium">{title}</div>
      <div className="mt-1 text-xs text-muted-foreground max-w-sm">{description}</div>
    </div>
  );
}

/**
 * "Not available yet" notice for features the backend can't back this pass
 * (integrations, org profile, budget change-log, per-source stats). Honest
 * placeholder — never fabricated data.
 */
export function NotAvailable({ note }: { note: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
      {note}
    </div>
  );
}
