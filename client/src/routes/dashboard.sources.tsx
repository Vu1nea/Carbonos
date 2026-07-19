import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { UploadCloud, Copy, CheckCircle2, RefreshCw } from "lucide-react";

export const Route = createFileRoute("/dashboard/sources")({
  head: () => ({ meta: [{ title: "Ingestion sources — CarbonOS" }] }),
  component: SourcesPage,
});

function SourcesPage() {
  const [uploaded, setUploaded] = useState(false);
  const snippet = `curl -X POST https://ingest.carbonos.dev/o/acme-ai/v1/events \\
  -H "x-carbonos-token: cot_live_9f8b…" \\
  -H "content-type: application/json" \\
  -d '{"model":"gpt-5","prompt_tokens":1420,"completion_tokens":312,"use_case":"code_gen"}'`;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <h1 className="text-display text-4xl">Ingestion sources</h1>
      <p className="text-muted-foreground mt-1">Where CarbonOS is receiving events from.</p>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <h3 className="text-display text-lg">Claude Code · OTel</h3>
            <span className="inline-flex items-center gap-1.5 text-xs text-leaf">
              <span className="relative h-2 w-2"><span className="absolute inset-0 rounded-full bg-leaf animate-ping" /><span className="relative block h-2 w-2 rounded-full bg-leaf" /></span>
              Connected
            </span>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">Last event 3s ago · 12,481 events / 24h</div>
          <div className="mt-4 text-xs text-muted-foreground">Endpoint</div>
          <div className="font-mono text-xs bg-muted rounded-md px-2 py-1.5 mt-1 truncate">ingest.carbonos.dev/o/acme-ai</div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft lg:col-span-2">
          <h3 className="text-display text-lg">Generic API</h3>
          <p className="text-sm text-muted-foreground mt-1">Send any AI call as JSON. Works with Copilot, Cursor, custom proxies.</p>
          <div className="mt-3 rounded-xl bg-bark text-cream p-4 font-mono text-xs relative">
            <pre className="whitespace-pre-wrap leading-relaxed">{snippet}</pre>
            <button onClick={() => navigator.clipboard?.writeText(snippet)}
              className="absolute top-3 right-3 inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md bg-cream/10 hover:bg-cream/20">
              <Copy className="h-3 w-3" /> Copy
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft lg:col-span-3">
          <h3 className="text-display text-lg">CSV bulk upload</h3>
          <p className="text-sm text-muted-foreground mt-1">For historical audits and CSRD reports.</p>
          <label className="mt-4 grid place-items-center rounded-2xl border-2 border-dashed border-border bg-secondary/30 hover:bg-secondary/60 transition-colors p-10 cursor-pointer">
            <input type="file" accept=".csv" className="hidden" onChange={() => setUploaded(true)} />
            {uploaded ? (
              <div className="text-center">
                <CheckCircle2 className="h-8 w-8 text-leaf mx-auto" />
                <div className="text-sm mt-2 font-medium">acme-ai-2026-Q2.csv uploaded</div>
                <div className="text-xs text-muted-foreground">Processed 42,910 rows · 3,281 kg CO₂e computed</div>
                <button onClick={() => setUploaded(false)} className="mt-3 text-xs text-clay inline-flex items-center gap-1.5"><RefreshCw className="h-3 w-3" /> Upload another</button>
              </div>
            ) : (
              <div className="text-center">
                <UploadCloud className="h-8 w-8 text-clay mx-auto" />
                <div className="text-sm mt-2 font-medium">Drop CSV here or click to browse</div>
                <div className="text-xs text-muted-foreground">Schema in <span className="underline">docs</span> · max 50MB</div>
              </div>
            )}
          </label>
        </div>
      </div>
    </motion.div>
  );
}
