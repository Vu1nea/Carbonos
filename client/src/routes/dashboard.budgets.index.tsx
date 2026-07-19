import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion } from "framer-motion";
import { DetailShell } from "@/components/DetailShell";
import { Pencil, ArrowRight, Check, X, Loader2 } from "lucide-react";
import { useBudgets, useSetBudget } from "@/hooks/api";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { heatFor, statusColor, daysLeftInMonth } from "@/lib/ui";
import { LoadingState, ErrorState, EmptyState } from "@/components/states";
import type { BudgetMode, BudgetRow } from "@/lib/types";

export const Route = createFileRoute("/dashboard/budgets/")({
  head: () => ({ meta: [{ title: "Team budgets — CarbonOS" }] }),
  component: BudgetsPage,
});

function BudgetsPage() {
  const { data, isLoading, isError, error, refetch } = useBudgets();
  const { user } = useCurrentUser();
  const canEdit = user?.role === "admin";

  return (
    <DetailShell
      title="Team budgets"
      description="Set monthly kg CO₂e ceilings. Choose how strict enforcement is."
      sidebarTitle="Enforcement modes"
      sidebarBody={
        <ul className="space-y-2">
          <li>
            <b>Advisory</b> — track only, no action.
          </li>
          <li>
            <b>Soft</b> — warn users when a call exceeds cap.
          </li>
          <li>
            <b>Hard</b> — block premium calls over 100%.
          </li>
        </ul>
      }
    >
      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.budgets.length === 0 ? (
        <EmptyState
          title="No budgets configured"
          description="Team budgets appear here once set."
        />
      ) : (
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
              {data.budgets.map((t, i) => (
                <BudgetRowView key={t.team} row={t} index={i} canEdit={canEdit} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DetailShell>
  );
}

function BudgetRowView({
  row,
  index,
  canEdit,
}: {
  row: BudgetRow;
  index: number;
  canEdit: boolean;
}) {
  const setBudget = useSetBudget();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(row.budget.toString());
  const daysLeft = daysLeftInMonth();

  const saveBudget = () => {
    const budget_kg = parseFloat(draft);
    if (!Number.isFinite(budget_kg) || budget_kg < 0) return;
    setBudget.mutate(
      { team: row.team, budget_kg, mode: row.mode },
      { onSuccess: () => setEditing(false) },
    );
  };

  const changeMode = (mode: BudgetMode) => {
    setBudget.mutate({ team: row.team, budget_kg: row.budget, mode });
  };

  return (
    <tr className="border-t border-border hover:bg-secondary/20">
      <td className="px-5 py-4 font-medium">{row.team}</td>
      <td className="px-5 py-4 text-right font-mono">
        {editing ? (
          <input
            type="number"
            value={draft}
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") saveBudget();
              if (e.key === "Escape") setEditing(false);
            }}
            className="w-20 rounded-md border border-border bg-background px-2 py-1 text-right"
          />
        ) : (
          <>{row.budget} kg</>
        )}
      </td>
      <td className="px-5 py-4 text-right font-mono">{row.actual} kg</td>
      <td className="px-5 py-4 w-64">
        <div className="flex items-center gap-3">
          <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, row.pct)}%` }}
              transition={{ delay: index * 0.05, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="h-full"
              style={{ background: heatFor(row.actual, row.budget * 1.2) }}
            />
          </div>
          <span className={`text-[10px] px-2 py-0.5 rounded-full ${statusColor(row.status)}`}>
            {row.pct}%
          </span>
        </div>
      </td>
      <td className="px-5 py-4">
        {canEdit ? (
          <select
            value={row.mode}
            onChange={(e) => changeMode(e.target.value as BudgetMode)}
            disabled={setBudget.isPending}
            className="text-xs rounded-md border border-border bg-background px-2 py-1 capitalize"
          >
            <option value="advisory">advisory</option>
            <option value="soft">soft</option>
            <option value="hard">hard</option>
          </select>
        ) : (
          <span className="text-xs capitalize text-muted-foreground">{row.mode}</span>
        )}
      </td>
      <td className="px-5 py-4 text-right font-mono text-muted-foreground">{daysLeft}</td>
      <td className="px-5 py-4 text-right">
        <div className="inline-flex items-center gap-3">
          {canEdit &&
            (editing ? (
              <span className="inline-flex items-center gap-1">
                <button
                  onClick={saveBudget}
                  disabled={setBudget.isPending}
                  className="p-1.5 rounded-md hover:bg-muted text-leaf"
                >
                  {setBudget.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setEditing(false);
                    setDraft(row.budget.toString());
                  }}
                  className="p-1.5 rounded-md hover:bg-muted"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ) : (
              <button onClick={() => setEditing(true)} className="p-1.5 rounded-md hover:bg-muted">
                <Pencil className="h-3.5 w-3.5" />
              </button>
            ))}
          <Link
            to="/dashboard/budgets/$team"
            params={{ team: encodeURIComponent(row.team) }}
            className="text-xs text-muted-foreground hover:text-bark inline-flex items-center gap-1"
          >
            History <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </td>
    </tr>
  );
}
