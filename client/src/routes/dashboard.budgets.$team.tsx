import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import { AreaChart, Area, ResponsiveContainer, XAxis, YAxis, Tooltip, ReferenceLine } from "recharts";
import { emissionsTrend } from "@/lib/mockData";

export const Route = createFileRoute("/dashboard/budgets/$team")({
  head: ({ params }) => ({ meta: [{ title: `${params.team} budget — CarbonOS` }] }),
  component: TeamBudgetPage,
});

function TeamBudgetPage() {
  const { team } = Route.useParams();
  const teamName = team.replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
  const burn = emissionsTrend.reduce<{ date: string; used: number; budget: number }[]>((acc, d, i) => {
    const prev = acc[i - 1]?.used ?? 0;
    acc.push({ date: d.date, used: +(prev + d.kg).toFixed(1), budget: 42 * (i + 1) });
    return acc;
  }, []);

  return (
    <DetailShell
      title={`${teamName} budget`}
      description="Burn-down through the month, plus a log of budget changes."
      sidebarTitle="Change log"
      sidebarBody={
        <ul className="space-y-2 text-xs">
          <li><b>Jun 12</b> — Alice raised budget 400 → 500 kg</li>
          <li><b>Jun 04</b> — Enforcement changed: soft → advisory</li>
          <li><b>May 30</b> — Created budget (400 kg)</li>
        </ul>
      }
    >
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <ResponsiveContainer width="100%" height={340}>
          <AreaChart data={burn} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
            <defs>
              <linearGradient id="burn" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.58 0.19 30)" stopOpacity={0.5} />
                <stop offset="100%" stopColor="oklch(0.58 0.19 30)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={3} />
            <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            <ReferenceLine y={500} stroke="var(--bark)" strokeDasharray="4 4" label={{ value: "cap 500kg", fill: "var(--bark)", fontSize: 10, position: "insideTopRight" }} />
            <Area type="monotone" dataKey="used" stroke="oklch(0.58 0.19 30)" strokeWidth={2.5} fill="url(#burn)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </DetailShell>
  );
}
