import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { TrendingDown, TrendingUp } from "lucide-react";
import { useDashboard } from "@/hooks/api";
import { daysLeftInMonth } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";

export const Route = createFileRoute("/dashboard/trend")({
  head: () => ({ meta: [{ title: "Emissions trend — CarbonOS" }] }),
  component: TrendPage,
});

function TrendPage() {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  return (
    <DetailShell
      title="Emissions trend"
      description="Daily kg CO₂e with your combined team budget overlaid."
      sidebarTitle="Batch vs real-time"
      sidebarBody={
        <>
          <p>
            Real-time completions cost more than a batched equivalent — idle GPU time counts too.
          </p>
          <p className="text-clay">Try: batch nightly test-writing jobs on off-peak grid.</p>
        </>
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.emissionsTrend.length === 0 ? (
        <EmptyState
          title="No trend data yet"
          description="Ingest AI usage over time to see the trend."
        />
      ) : (
        <TrendContent data={data} />
      )}
    </DetailShell>
  );
}

function TrendContent({ data }: { data: import("@/lib/types").DashboardResponse }) {
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const totalBudget = data.teamBudgets.reduce((s, t) => s + t.budget, 0);
  const dailyBudget = totalBudget > 0 ? totalBudget / daysInMonth : 0;
  const delta = data.deltas.totalKgPct;
  const rising = delta > 0;

  return (
    <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
      <div className="flex items-center justify-between mb-3">
        <div className="text-xs text-muted-foreground">
          {daysLeftInMonth()} days left in the budget period
        </div>
        {delta !== 0 && (
          <span
            className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md ${rising ? "bg-clay/20 text-clay" : "bg-sage/30 text-bark"}`}
          >
            {rising ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {Math.abs(delta)}% vs prior 30 days
          </span>
        )}
      </div>
      <ResponsiveContainer width="100%" height={360}>
        <LineChart data={data.emissionsTrend} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
          <XAxis
            dataKey="date"
            tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            tickLine={false}
            axisLine={false}
            interval={2}
          />
          <YAxis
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
          {dailyBudget > 0 && (
            <ReferenceLine
              y={dailyBudget}
              stroke="oklch(0.58 0.19 30)"
              strokeDasharray="4 4"
              label={{
                value: `budget ${dailyBudget.toFixed(1)}kg/day`,
                fill: "oklch(0.58 0.19 30)",
                fontSize: 10,
                position: "insideTopRight",
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="kg"
            stroke="oklch(0.415 0.028 55)"
            strokeWidth={2.5}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
