import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { DetailShell } from "@/components/DetailShell";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { useDashboard } from "@/hooks/api";
import { chartColors } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";

export const Route = createFileRoute("/dashboard/green-score")({
  head: () => ({ meta: [{ title: "Green AI Score — CarbonOS" }] }),
  component: GreenScorePage,
});

function GreenScorePage() {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  return (
    <DetailShell
      title="Green AI Score"
      description="A single number for how efficient your AI usage is (100 = best)."
      sidebarTitle="What moves the score"
      sidebarBody={
        <>
          <p>
            The score reflects your token-weighted model choices versus the most carbon-intensive
            model available.
          </p>
          <p className="text-clay">
            Shifting volume from premium to mini-tier models raises it directly.
          </p>
        </>
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.rowCount === 0 ? (
        <EmptyState
          title="No score yet"
          description="Ingest AI usage to compute your Green AI Score."
        />
      ) : (
        <GreenScoreContent data={data} />
      )}
    </DetailShell>
  );
}

function GreenScoreContent({ data }: { data: import("@/lib/types").DashboardResponse }) {
  const totalKg = data.emissionsByModel.reduce((s, m) => s + m.kg, 0) || 1;
  const modelMix = data.emissionsByModel.map((m) => ({
    model: m.name,
    kg: m.kg,
    share: Math.round((m.kg / totalKg) * 100),
  }));
  const delta = data.deltas.greenScorePct;

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          {data.greenScoreTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <LineChart
                data={data.greenScoreTrend}
                margin={{ top: 10, right: 10, bottom: 0, left: -10 }}
              >
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  interval={4}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  stroke="oklch(0.62 0.14 145)"
                  strokeWidth={3}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <EmptyState title="No score history yet" description="" />
          )}
        </div>
        <div className="rounded-2xl bg-bark text-cream p-6 shadow-lift flex flex-col justify-center items-center">
          <div className="text-xs uppercase tracking-widest text-cream/60">Current</div>
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring" }}
            className="text-display text-7xl mt-1 text-sage"
          >
            {Math.round(data.greenAiScore)}
          </motion.div>
          <div className="text-xs text-cream/60 mt-1">of 100</div>
          {delta !== 0 && (
            <div className="mt-4 text-xs text-cream/70 text-center">
              {delta > 0 ? "↑" : "↓"} {Math.abs(delta)}% vs prior 30 days
            </div>
          )}
        </div>
      </div>
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
          Model mix (share of emissions)
        </div>
        <div className="space-y-3">
          {modelMix.map((m, i) => (
            <div key={m.model}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>{m.model}</span>
                <span className="font-mono text-muted-foreground">{m.share}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, m.share)}%` }}
                  transition={{ delay: i * 0.06, duration: 0.9 }}
                  className="h-full"
                  style={{ background: chartColors[i % chartColors.length] }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
