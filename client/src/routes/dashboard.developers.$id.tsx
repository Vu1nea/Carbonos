import { createFileRoute } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip, PieChart, Pie, Cell } from "recharts";
import { emissionsTrend, emissionsByUseCase, modelMix } from "@/lib/mockData";

export const Route = createFileRoute("/dashboard/developers/$id")({
  head: ({ params }) => ({ meta: [{ title: `${params.id} — Developer detail` }] }),
  component: DeveloperDetail,
});

const colors = ["oklch(0.771 0.104 122)","oklch(0.622 0.062 55)","oklch(0.415 0.028 55)","oklch(0.908 0.058 118)","oklch(0.75 0.14 75)"];

function DeveloperDetail() {
  const { id } = Route.useParams();
  const name = id.replace(/-/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase());
  return (
    <DetailShell
      title={name}
      description="Personal emissions history, model mix, and use-case breakdown."
      sidebarTitle="Their carbon story"
      sidebarBody={
        <>
          <p><b>{name}</b> is 40% above team average — mostly from long-context refactors on premium models.</p>
          <p className="text-clay">Recommendation: enable prompt caching for the top 3 repos.</p>
        </>
      }
    >
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Personal 30-day trend</div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={emissionsTrend}>
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={4} />
            <YAxis tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            <Line type="monotone" dataKey="kg" stroke="oklch(0.415 0.028 55)" strokeWidth={2.5} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Model mix</div>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={modelMix} dataKey="kg" nameKey="model" innerRadius={45} outerRadius={80}>
                {modelMix.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Use case mix</div>
          <ul className="space-y-3">
            {emissionsByUseCase.map((u, i) => (
              <li key={u.name}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span>{u.name}</span><span className="font-mono text-muted-foreground">{u.pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full animate-grow-bar" style={{ width: `${u.pct * 2}%`, background: colors[i % colors.length] }} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </DetailShell>
  );
}
