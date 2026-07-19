import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { UploadCloud, Copy, CheckCircle2, RefreshCw, Loader2, AlertTriangle } from "lucide-react";
import { useHealth, useUploadCsv } from "@/hooks/api";
import { API_BASE_URL } from "@/lib/config";
import { NotAvailable } from "@/components/states";

export const Route = createFileRoute("/dashboard/sources")({
  head: () => ({ meta: [{ title: "Ingestion sources — CarbonOS" }] }),
  component: SourcesPage,
});

function SourcesPage() {
  const health = useHealth();
  const upload = useUploadCsv();

  const eventsStored = health.data?.events_stored ?? 0;
  const connected = health.data?.status === "ok";

  const snippet = `curl -X POST ${API_BASE_URL}/api/ingest \\
  -H "content-type: application/json" \\
  -d '{"model":"gpt-4o","tokens_in":1420,"tokens_out":312,"use_case":"code_gen","developer_name":"You","team":"Backend"}'`;

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) upload.mutate(file);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <h1 className="text-display text-4xl">Ingestion sources</h1>
      <p className="text-muted-foreground mt-1">Where CarbonOS is receiving events from.</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h3 className="text-display text-lg">Claude Code · OTel</h3>
            {health.isLoading ? (
              <span className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                <Loader2 className="h-3 w-3 animate-spin" /> Checking…
              </span>
            ) : connected ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-leaf">
                <span className="relative h-2 w-2">
                  <span className="absolute inset-0 rounded-full bg-leaf animate-ping" />
                  <span className="relative block h-2 w-2 rounded-full bg-leaf" />
                </span>
                Reachable
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-danger">
                <AlertTriangle className="h-3 w-3" /> Offline
              </span>
            )}
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            {eventsStored.toLocaleString()} events stored
          </div>
          <div className="mt-4 text-xs text-muted-foreground">OTLP endpoint</div>
          <div className="font-mono text-xs bg-muted rounded-md px-2 py-1.5 mt-1 truncate">
            {API_BASE_URL}/v1/logs
          </div>
          <div className="mt-3">
            <NotAvailable note="Per-source rate (events/24h, last-event time) isn't exposed yet — only the total stored count. Flagged as a backend task." />
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft lg:col-span-2">
          <h3 className="text-display text-lg">Generic API</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Send any AI call as JSON to <span className="font-mono">/api/ingest</span>. Works with
            Copilot, Cursor, custom proxies.
          </p>
          <div className="mt-3 rounded-xl bg-bark text-cream p-4 font-mono text-xs relative">
            <pre className="whitespace-pre-wrap leading-relaxed">{snippet}</pre>
            <button
              onClick={() => navigator.clipboard?.writeText(snippet)}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md bg-cream/10 hover:bg-cream/20"
            >
              <Copy className="h-3 w-3" /> Copy
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft lg:col-span-3">
          <h3 className="text-display text-lg">CSV bulk upload</h3>
          <p className="text-sm text-muted-foreground mt-1">
            For historical audits and CSRD reports.
          </p>
          <label className="mt-4 grid place-items-center rounded-2xl border-2 border-dashed border-border bg-secondary/30 hover:bg-secondary/60 transition-colors p-10 cursor-pointer">
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={onFile}
              disabled={upload.isPending}
            />
            {upload.isPending ? (
              <div className="text-center">
                <Loader2 className="h-8 w-8 text-clay mx-auto animate-spin" />
                <div className="text-sm mt-2 font-medium">Uploading & computing emissions…</div>
              </div>
            ) : upload.isSuccess ? (
              <div className="text-center">
                <CheckCircle2 className="h-8 w-8 text-leaf mx-auto" />
                <div className="text-sm mt-2 font-medium">
                  Processed {upload.data.rows_processed.toLocaleString()} rows
                </div>
                <div className="text-xs text-muted-foreground">
                  Your dashboard has been updated.
                </div>
                <button
                  onClick={() => upload.reset()}
                  className="mt-3 text-xs text-clay inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="h-3 w-3" /> Upload another
                </button>
              </div>
            ) : upload.isError ? (
              <div className="text-center">
                <AlertTriangle className="h-8 w-8 text-danger mx-auto" />
                <div className="text-sm mt-2 font-medium">Upload failed</div>
                <div className="text-xs text-muted-foreground max-w-md">
                  {upload.error instanceof Error ? upload.error.message : "Please try again."}
                </div>
                <button
                  onClick={() => upload.reset()}
                  className="mt-3 text-xs text-clay inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="h-3 w-3" /> Try again
                </button>
              </div>
            ) : (
              <div className="text-center">
                <UploadCloud className="h-8 w-8 text-clay mx-auto" />
                <div className="text-sm mt-2 font-medium">Drop CSV here or click to browse</div>
                <div className="text-xs text-muted-foreground">
                  Sent to <span className="font-mono">/api/upload</span>
                </div>
              </div>
            )}
          </label>
        </div>
      </div>
    </motion.div>
  );
}
