import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { useDashboard } from "@/hooks/api";
import { chartColors } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";

export const Route = createFileRoute("/dashboard/use-cases")({
  head: () => ({ meta: [{ title: "Emissions by use case — CarbonOS" }] }),
  component: UseCasesPage,
});

function UseCasesPage() {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  return (
    <DetailShell
      title="Emissions by use case"
      description="Where the CO₂e is going, category by category."
      sidebarTitle="Context length"
      sidebarBody={
        <>
          <p>
            Long context windows dominate refactoring and docs. A 200k-token prompt emits far more
            than an 8k one.
          </p>
          <p className="text-clay">Try: split large refactors into scoped diffs.</p>
        </>
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.emissionsByUseCase.length === 0 ? (
        <EmptyState
          title="No use-case data yet"
          description="Ingest AI usage to see use-case breakdowns."
        />
      ) : (
        <UseCasesContent data={data} />
      )}
    </DetailShell>
  );
}

function UseCasesContent({ data }: { data: import("@/lib/types").DashboardResponse }) {
  const cats = data.emissionsByUseCase.map((u) => u.name);
  return (
    <>
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <ResponsiveContainer width="100%" height={340}>
          <AreaChart data={data.useCaseTrend} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
            <defs>
              {cats.map((c, i) => (
                <linearGradient key={c} id={`g${i}`} x1="0" x2="0" y1="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={chartColors[i % chartColors.length]}
                    stopOpacity={0.85}
                  />
                  <stop
                    offset="100%"
                    stopColor={chartColors[i % chartColors.length]}
                    stopOpacity={0.15}
                  />
                </linearGradient>
              ))}
            </defs>
            <XAxis
              dataKey="date"
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
              tickLine={false}
              axisLine={false}
              interval={4}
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
            <Legend wrapperStyle={{ fontSize: 11 }} />
            {cats.map((c, i) => (
              <Area
                key={c}
                type="monotone"
                dataKey={c}
                stackId="1"
                stroke={chartColors[i % chartColors.length]}
                fill={`url(#g${i})`}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {data.emissionsByUseCase.map((u, i) => (
          <div key={u.name}>
            <div className="text-xs text-muted-foreground truncate">{u.name}</div>
            <div className="text-display text-2xl mt-1">
              {u.kg.toFixed(1)}
              <span className="text-xs text-muted-foreground"> kg</span>
            </div>
            <div
              className="mt-2 h-1 rounded-full"
              style={{ background: chartColors[i % chartColors.length] }}
            />
          </div>
        ))}
      </div>
    </>
  );
}
