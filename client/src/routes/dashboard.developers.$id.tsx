import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useMyDashboard } from "@/hooks/api";
import { chartColors, fromDevSlug } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";

export const Route = createFileRoute("/dashboard/developers/$id")({
  head: ({ params }) => ({ meta: [{ title: `${fromDevSlug(params.id)} — Developer detail` }] }),
  component: DeveloperDetail,
});

function DeveloperDetail() {
  const { id } = Route.useParams();
  const name = fromDevSlug(id);
  const { data, isLoading, isError, error, refetch } = useMyDashboard(name);

  const topModel = data?.emissionsByModel[0]?.name;

  return (
    <DetailShell
      title={name}
      description="Personal emissions history, model mix, and use-case breakdown."
      sidebarTitle="Their carbon story"
      sidebarBody={
        data && data.rowCount > 0 ? (
          <>
            <p>
              <b>{name}</b> emitted <b>{data.totalKg.toFixed(1)} kg CO₂e</b> across{" "}
              {data.rowCount.toLocaleString()} calls.
            </p>
            {topModel && (
              <p className="text-clay">
                Most-used model: {topModel}. Routing its non-critical calls to a mini tier cuts this
                fastest.
              </p>
            )}
          </>
        ) : (
          <p>No usage recorded for this developer in the current window.</p>
        )
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.rowCount === 0 ? (
        <EmptyState
          title="No usage for this developer"
          description="This developer has no ingested events yet."
        />
      ) : (
        <>
          <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
              Personal daily trend
            </div>
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={data.emissionsTrend}>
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

          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                Model mix
              </div>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={data.emissionsByModel}
                    dataKey="kg"
                    nameKey="name"
                    innerRadius={45}
                    outerRadius={80}
                  >
                    {data.emissionsByModel.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                Use case mix
              </div>
              <ul className="space-y-3">
                {data.emissionsByUseCase.map((u, i) => (
                  <li key={u.name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span>{u.name}</span>
                      <span className="font-mono text-muted-foreground">{u.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${Math.min(100, u.pct)}%`,
                          background: chartColors[i % chartColors.length],
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </DetailShell>
  );
}
