import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
} from "recharts";
import { useTeamDashboard } from "@/hooks/api";
import { LoadingState, ErrorState, EmptyState, NotAvailable } from "@/components/states";

export const Route = createFileRoute("/dashboard/budgets/$team")({
  head: ({ params }) => ({
    meta: [{ title: `${decodeURIComponent(params.team)} budget — CarbonOS` }],
  }),
  component: TeamBudgetPage,
});

function TeamBudgetPage() {
  const { team } = Route.useParams();
  const teamName = decodeURIComponent(team);
  const { data, isLoading, isError, error, refetch } = useTeamDashboard(teamName);

  const budgetRow = data?.teamBudgets.find((b) => b.team === teamName);
  const cap = budgetRow?.budget ?? 0;

  // Cumulative burn-down from the team-scoped daily trend.
  const burn = (data?.emissionsTrend ?? []).reduce<{ date: string; used: number }[]>(
    (acc, d, i) => {
      const prev = acc[i - 1]?.used ?? 0;
      acc.push({ date: d.date, used: +(prev + d.kg).toFixed(2) });
      return acc;
    },
    [],
  );

  return (
    <DetailShell
      title={`${teamName} budget`}
      description="Cumulative burn-down through the current window."
      sidebarTitle="Change log"
      sidebarBody={
        <NotAvailable note="Budget change history isn't tracked yet — it needs a persisted audit log on the backend. Flagged as a backend task." />
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || burn.length === 0 ? (
        <EmptyState
          title="No usage for this team yet"
          description="This team has no ingested events in the current window."
        />
      ) : (
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <ResponsiveContainer width="100%" height={340}>
            <AreaChart data={burn} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
              <defs>
                <linearGradient id="burn" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="oklch(0.58 0.19 30)" stopOpacity={0.5} />
                  <stop offset="100%" stopColor="oklch(0.58 0.19 30)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                tickLine={false}
                axisLine={false}
                interval={3}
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
              {cap > 0 && (
                <ReferenceLine
                  y={cap}
                  stroke="var(--bark)"
                  strokeDasharray="4 4"
                  label={{
                    value: `cap ${cap}kg`,
                    fill: "var(--bark)",
                    fontSize: 10,
                    position: "insideTopRight",
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="used"
                stroke="oklch(0.58 0.19 30)"
                strokeWidth={2.5}
                fill="url(#burn)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </DetailShell>
  );
}
