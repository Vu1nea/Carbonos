import { createFileRoute } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { DetailShell } from "@/components/DetailShell";
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { greenScoreTrend, modelMix } from "@/lib/mockData";

export const Route = createFileRoute("/dashboard/green-score")({
  head: () => ({ meta: [{ title: "Green AI Score — CarbonOS" }] }),
  component: GreenScorePage,
});

const colors = ["oklch(0.771 0.104 122)","oklch(0.622 0.062 55)","oklch(0.415 0.028 55)","oklch(0.908 0.058 118)","oklch(0.75 0.14 75)"];

function GreenScorePage() {
  return (
    <DetailShell
      title="Green AI Score"
      description="A single number for how efficient your AI usage is (100 = best)."
      sidebarTitle="Caching pays off"
      sidebarBody={
        <>
          <p>Turning on prompt caching for repeated queries adds an average of +8 points within a week.</p>
          <p className="text-clay">You're using caching on 34% of eligible calls.</p>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
        <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={greenScoreTrend} margin={{ top: 10, right: 10, bottom: 0, left: -10 }}>
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} interval={4} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "var(--muted-foreground)" }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "1px solid var(--border)", borderRadius: 10, fontSize: 12 }} />
              <Line type="monotone" dataKey="score" stroke="oklch(0.62 0.14 145)" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="rounded-2xl bg-bark text-cream p-6 shadow-lift flex flex-col justify-center items-center">
          <div className="text-xs uppercase tracking-widest text-cream/60">Current</div>
          <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring" }}
            className="text-display text-7xl mt-1 text-sage">72</motion.div>
          <div className="text-xs text-cream/60 mt-1">of 100</div>
          <div className="mt-4 text-xs text-cream/70 text-center">↑ 6 points in 30 days</div>
        </div>
      </div>
      <div className="rounded-2xl bg-card border border-border p-5 shadow-soft">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">Model tier mix</div>
        <div className="space-y-3">
          {modelMix.map((m, i) => (
            <div key={m.model}>
              <div className="flex items-center justify-between text-sm mb-1">
                <span>{m.model}</span><span className="font-mono text-muted-foreground">{m.share}%</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${m.share * 2.5}%` }} transition={{ delay: i * 0.06, duration: 0.9 }}
                  className="h-full" style={{ background: colors[i % colors.length] }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </DetailShell>
  );
}
