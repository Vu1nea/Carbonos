import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { DetailShell } from "@/components/DetailShell";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from "recharts";
import { emissionsTrend } from "@/lib/mockData";

export const Route = createFileRoute("/dashboard/trend")({
  head: () => ({ meta: [{ title: "Emissions trend — CarbonOS" }] }),
  component: TrendPage,
});

function TrendPage() {
  const [compare, setCompare] = useState(true);
  const withPrev = emissionsTrend.map((d, i) => ({ ...d, prev: +(d.kg * (0.82 + Math.sin(i / 5) * 0.05)).toFixed(1) }));
  return (
    <DetailShell
      title="Emissions trend"
      description="Zoom, compare periods, overlay your budget line."
      sidebarTitle="Batch vs real-time"
      sidebarBody={
        <>
          <p>Real-time completions cost 3× a batched equivalent — because idle GPU time counts too.</p>
          <p className="text-clay">Try: batch nightly test-writing jobs on off-peak grid.</p>
        </>
      }
    >
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <label className="inline-flex items-center gap-2 text-sm mb-3">
          <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} className="accent-bark" />
          Compare to previous 30 days
        </label>
        <ResponsiveContainer width="100%" height={360}>
          <LineChart data={withPrev} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={2} />
            <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            <ReferenceLine y={42} stroke="oklch(0.58 0.19 30)" strokeDasharray="4 4" label={{ value: "budget 42kg/day", fill: "oklch(0.58 0.19 30)", fontSize: 10, position: "insideTopRight" }} />
            {compare && <Line type="monotone" dataKey="prev" stroke="oklch(0.622 0.062 55)" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />}
            <Line type="monotone" dataKey="kg" stroke="oklch(0.415 0.028 55)" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </DetailShell>
  );
}
