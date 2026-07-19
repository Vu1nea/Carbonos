import { createFileRoute, Link } from "@tanstack/react-router";
import { DetailShell } from "@/components/DetailShell";
import { BarChart, Bar, ResponsiveContainer, Cell, XAxis, YAxis, Tooltip } from "recharts";
import { emissionsByDev, heatFor } from "@/lib/mockData";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/dashboard/developers/")({
  head: () => ({ meta: [{ title: "Emissions by developer — CarbonOS" }] }),
  component: DevelopersPage,
});

function DevelopersPage() {
  return (
    <DetailShell
      title="Emissions by developer"
      description="Who's driving the most CO₂e this window — and by how much."
      sidebarTitle="Model tier + call volume"
      sidebarBody={
        <>
          <p>Premium-tier models emit ~4× per call compared to mini-tier. Alice's 8,421 calls to premium account for 32% of org emissions alone.</p>
          <p className="text-clay">Try: route refactors + docs to a mini tier.</p>
        </>
      }
    >
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={emissionsByDev} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
            <Tooltip cursor={{ fill: "oklch(0.771 0.104 122 / 0.15)" }} contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
            <Bar dataKey="kg" radius={[8,8,0,0]}>
              {emissionsByDev.map((d) => <Cell key={d.name} fill={heatFor(d.kg, 500)} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="rounded-2xl bg-card border border-border shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="text-left px-5 py-3">Developer</th>
              <th className="text-left px-5 py-3">Team</th>
              <th className="text-right px-5 py-3">Calls</th>
              <th className="text-left px-5 py-3">Tier</th>
              <th className="text-right px-5 py-3">kg CO₂e</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {emissionsByDev.map((d) => (
              <tr key={d.name} className="border-t border-border hover:bg-secondary/20">
                <td className="px-5 py-3 font-medium">{d.name}</td>
                <td className="px-5 py-3 text-muted-foreground">{d.team}</td>
                <td className="px-5 py-3 text-right font-mono">{d.calls.toLocaleString()}</td>
                <td className="px-5 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-secondary">{d.tier}</span></td>
                <td className="px-5 py-3 text-right font-mono">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ background: heatFor(d.kg, 500) }} />
                    {d.kg.toFixed(1)}
                  </span>
                </td>
                <td className="px-5 py-3 text-right">
                  <Link to="/dashboard/developers/$id" params={{ id: d.name.toLowerCase().replace(" ","-") }}
                    className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1">
                    View <ArrowRight className="h-3 w-3" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DetailShell>
  );
}
