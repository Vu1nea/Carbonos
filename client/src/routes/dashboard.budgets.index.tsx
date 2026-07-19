import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { DetailShell } from "@/components/DetailShell";
import { teamBudgets, heatFor, statusColor, CURRENT_USER } from "@/lib/mockData";
import { Pencil, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/dashboard/budgets/")({
  head: () => ({ meta: [{ title: "Team budgets — CarbonOS" }] }),
  component: BudgetsPage,
});

function BudgetsPage() {
  const canEdit = CURRENT_USER.role === "admin";
  return (
    <DetailShell
      title="Team budgets"
      description="Set monthly kg CO₂e ceilings. Choose how strict enforcement is."
      sidebarTitle="Enforcement modes"
      sidebarBody={
        <ul className="space-y-2">
          <li><b>Advisory</b> — track only, no action.</li>
          <li><b>Soft</b> — warn users when a call exceeds cap.</li>
          <li><b>Hard</b> — block premium calls over 100%.</li>
        </ul>
      }
    >
      <div className="rounded-2xl bg-card border border-border shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
            <tr>
              <th className="text-left px-5 py-3">Team</th>
              <th className="text-right px-5 py-3">Budget</th>
              <th className="text-right px-5 py-3">Used</th>
              <th className="text-left px-5 py-3">Progress</th>
              <th className="text-left px-5 py-3">Mode</th>
              <th className="text-right px-5 py-3">Days left</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {teamBudgets.map((t, i) => (
              <tr key={t.team} className="border-t border-border hover:bg-secondary/20">
                <td className="px-5 py-4 font-medium">{t.team}</td>
                <td className="px-5 py-4 text-right font-mono">{t.budget} kg</td>
                <td className="px-5 py-4 text-right font-mono">{t.actual} kg</td>
                <td className="px-5 py-4 w-64">
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, t.pct)}%` }} transition={{ delay: i * 0.05, duration: 0.9, ease: [0.22,1,0.36,1] }}
                        className="h-full" style={{ background: heatFor(t.actual, t.budget * 1.2) }} />
                    </div>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusColor(t.status)}`}>{t.pct}%</span>
                  </div>
                </td>
                <td className="px-5 py-4">
                  {canEdit ? (
                    <select defaultValue={t.mode} className="text-xs rounded-md border border-border bg-background px-2 py-1">
                      <option>advisory</option><option>soft</option><option>hard</option>
                    </select>
                  ) : <span className="text-xs capitalize text-muted-foreground">{t.mode}</span>}
                </td>
                <td className="px-5 py-4 text-right font-mono text-muted-foreground">{t.daysLeft}</td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-3">
                    {canEdit && <button className="p-1.5 rounded-md hover:bg-muted"><Pencil className="h-3.5 w-3.5" /></button>}
                    <Link to="/dashboard/budgets/$team" params={{ team: t.team.toLowerCase().replace(/ /g, "-") }}
                      className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1">
                      History <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DetailShell>
  );
}
