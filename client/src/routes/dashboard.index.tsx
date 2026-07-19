import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, Tooltip, PieChart, Pie } from "recharts";
import { TrendingDown, TrendingUp, ArrowUpRight, ArrowRight, Sparkles, Leaf } from "lucide-react";
import { useEffect, useState } from "react";
import { useDashboard } from "@/hooks/api";
import { heatFor, statusColor, chartColors, initials, toDevSlug } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";

export const Route = createFileRoute("/dashboard/")({
  head: () => ({ meta: [{ title: "Overview — CarbonOS" }] }),
  component: DashboardHome,
});

function useCountUp(target: number, duration = 1000) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(target * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

function DashboardHome() {
  const { data, isLoading, isError, error, refetch } = useDashboard();

  const total = useCountUp(data?.totalKg ?? 0);
  const score = useCountUp(data?.greenAiScore ?? 0, 1200);

  if (isLoading) return <LoadingState label="Loading dashboard…" />;
  if (isError) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || data.rowCount === 0) {
    return (
      <EmptyState
        title="No emissions data yet"
        description="Connect Claude Code or upload a CSV in Sources to populate your dashboard."
      />
    );
  }

  const topDevs = data.emissionsByDev.slice(0, 5);
  const useCases = data.emissionsByUseCase;
  const trend = data.emissionsTrend;
  const budgets = data.teamBudgets;
  const trendMax = Math.max(...trend.map((d) => d.kg), 0);
  const trendPeakIdx = trend.findIndex((d) => d.kg === trendMax);
  const devMaxKg = topDevs.length ? topDevs[0].kg : 1;
  const avgKg =
    data.emissionsByDev.reduce((s, d) => s + d.kg, 0) / (data.emissionsByDev.length || 1);
  const devsOverAvg = data.emissionsByDev.filter((d) => d.kg > avgKg).length;

  return (
    <div className="h-full min-h-0 grid gap-4 md:grid-cols-[minmax(0,1fr)_320px] md:grid-rows-[auto_minmax(0,1fr)]">
      {/* LEFT COLUMN */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="md:col-start-1 md:row-start-1 md:row-span-2 rounded-3xl bg-card border border-border/60 shadow-soft p-5 flex flex-col min-h-0"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-display text-2xl">Overview</h1>
            <div className="text-xs text-muted-foreground mt-0.5">Org-wide · last 30 days</div>
          </div>
          <button className="inline-flex items-center gap-2 rounded-full bg-muted/60 border border-border/60 px-3 py-1.5 text-xs hover:bg-muted">
            Last 30 days <ArrowRight className="h-3 w-3 rotate-90" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <KpiTile
            icon={Leaf}
            label="Total emissions"
            value={total.toFixed(1)}
            unit="kg CO₂e"
            delta={data.deltas.totalKgPct}
            higherIsBetter={false}
            highlighted
          />
          <KpiTile
            icon={Sparkles}
            label="Green AI Score"
            value={Math.round(score).toString()}
            unit="/ 100"
            delta={data.deltas.greenScorePct}
            higherIsBetter
          />
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-[15px] font-semibold text-bark">
                {devsOverAvg} developers above average
              </div>
              <div className="text-xs text-muted-foreground">
                Nudge them toward efficient models.
              </div>
            </div>
            <Link
              to="/dashboard/developers"
              className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1"
            >
              View all <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="mt-3 flex items-end gap-5">
            {topDevs.map((d, i) => (
              <motion.div
                key={d.name}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                className="flex flex-col items-center gap-1.5 group"
              >
                <Link
                  to="/dashboard/developers/$id"
                  params={{ id: toDevSlug(d.name) }}
                  className="relative"
                >
                  <div
                    className="h-12 w-12 rounded-full grid place-items-center text-bark text-sm font-semibold ring-2 ring-card transition-transform group-hover:-translate-y-0.5"
                    style={{ background: heatFor(d.kg, devMaxKg) }}
                  >
                    {initials(d.name)}
                  </div>
                  {i === 0 && <span className="absolute inset-0 rounded-full animate-pulse-ring" />}
                </Link>
                <div className="text-[11px] text-bark font-medium">{d.name.split(" ")[0]}</div>
                <div className="text-[10px] text-muted-foreground">{d.kg.toFixed(1)} kg</div>
              </motion.div>
            ))}
            <Link to="/dashboard/developers" className="flex flex-col items-center gap-1.5">
              <div className="h-12 w-12 rounded-full border border-dashed border-border grid place-items-center text-muted-foreground hover:border-bark hover:text-bark">
                <ArrowRight className="h-4 w-4" />
              </div>
              <div className="text-[11px] text-muted-foreground">View all</div>
            </Link>
          </div>
        </div>

        <div className="mt-5 flex-1 min-h-0 rounded-2xl bg-muted/30 p-4 flex flex-col">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[15px] font-semibold">Emissions trend</div>
              <div className="text-xs text-muted-foreground">Daily kg CO₂e</div>
            </div>
          </div>
          <div className="relative flex-1 min-h-0 mt-2">
            <div className="absolute left-4 bottom-4 text-display text-4xl md:text-5xl text-bark/20 select-none pointer-events-none">
              {data.totalKg.toFixed(0)}
              <span className="text-lg">kg</span>
            </div>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
                  tickLine={false}
                  axisLine={false}
                  interval={4}
                />
                <Tooltip
                  cursor={{ fill: "oklch(0.771 0.104 122 / 0.12)" }}
                  contentStyle={{
                    background: "var(--card)",
                    border: "1px solid var(--border)",
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="kg" radius={[6, 6, 0, 0]}>
                  {trend.map((_, i) => (
                    <Cell
                      key={i}
                      fill={
                        i === trendPeakIdx ? "oklch(0.62 0.14 145)" : "oklch(0.415 0.028 55 / 0.12)"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </motion.section>

      {/* RIGHT COLUMN — top: use cases */}
      <motion.aside
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        className="md:col-start-2 md:row-start-1 rounded-3xl bg-card border border-border/60 shadow-soft p-4 flex flex-col min-h-0"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-display text-lg">By use case</h3>
          <Link
            to="/dashboard/use-cases"
            className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1"
          >
            All <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        {useCases.length === 0 ? (
          <EmptyState title="No use-case data" description="" />
        ) : (
          <div className="mt-2 flex items-center gap-3">
            <div className="h-24 w-24 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={useCases}
                    dataKey="kg"
                    nameKey="name"
                    innerRadius={28}
                    outerRadius={44}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {useCases.map((_, i) => (
                      <Cell key={i} fill={chartColors[i % chartColors.length]} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 grid place-items-center">
                <div className="text-center">
                  <div className="text-display text-sm leading-none">{data.totalKg.toFixed(0)}</div>
                  <div className="text-[9px] text-muted-foreground">kg</div>
                </div>
              </div>
            </div>
            <ul className="flex-1 min-w-0 space-y-1">
              {useCases.slice(0, 4).map((u, i) => (
                <li key={u.name} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2 w-2 rounded-sm shrink-0"
                    style={{ background: chartColors[i] }}
                  />
                  <span className="flex-1 truncate">{u.name}</span>
                  <span className="text-muted-foreground tabular-nums">{u.pct}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </motion.aside>

      {/* RIGHT COLUMN — bottom: team budgets */}
      <motion.aside
        initial={{ opacity: 0, x: 8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.05 }}
        className="md:col-start-2 md:row-start-2 rounded-3xl bg-card border border-border/60 shadow-soft p-4 flex flex-col min-h-0"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-display text-lg">Team budgets</h3>
          <Link
            to="/dashboard/budgets"
            className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1"
          >
            All <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <ul className="mt-2 flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
          {budgets.map((t, i) => (
            <motion.li
              key={t.team}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 * i }}
              className="rounded-2xl border border-border/60 p-3 hover:bg-muted/30 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="text-xs font-medium truncate">{t.team}</div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${statusColor(t.status)}`}>
                  {t.pct}%
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1">
                <div className="text-display text-base">{t.actual}</div>
                <div className="text-[10px] text-muted-foreground">/ {t.budget} kg</div>
              </div>
              <div className="mt-1.5 h-1 rounded-full bg-muted overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, t.pct)}%` }}
                  transition={{ duration: 1, delay: 0.15 + 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full"
                  style={{ background: heatFor(t.actual, t.budget * 1.2) }}
                />
              </div>
            </motion.li>
          ))}
        </ul>
        <Link
          to="/dashboard/budgets"
          className="mt-2 text-center text-xs py-2 rounded-full bg-muted/60 hover:bg-muted text-bark"
        >
          All budgets
        </Link>
      </motion.aside>
    </div>
  );
}

function KpiTile({
  icon: Icon,
  label,
  value,
  unit,
  delta,
  higherIsBetter,
  highlighted = false,
}: {
  icon: typeof Leaf;
  label: string;
  value: string;
  unit: string;
  delta: number;
  higherIsBetter: boolean;
  highlighted?: boolean;
}) {
  const good = higherIsBetter ? delta > 0 : delta < 0;
  const rising = delta > 0;
  return (
    <motion.div
      whileHover={{ y: -2 }}
      className={`relative rounded-2xl p-4 border transition-shadow ${
        highlighted ? "bg-secondary/60 border-sage/40 shadow-soft" : "bg-muted/30 border-border/60"
      }`}
    >
      <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="mt-2 flex items-baseline gap-1.5">
        <div className="text-display text-3xl md:text-4xl font-medium tabular-nums">{value}</div>
        <div className="text-xs text-muted-foreground">{unit}</div>
      </div>
      {delta !== 0 && (
        <div
          className={`mt-1 inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md ${
            good ? "bg-sage/30 text-bark" : "bg-clay/20 text-clay"
          }`}
        >
          {rising ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
          {Math.abs(delta)}% vs prior 30 days
        </div>
      )}
    </motion.div>
  );
}
