import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UserPlus, X, Loader2 } from "lucide-react";
import { useUsers, useAddUser } from "@/hooks/api";
import { LoadingState, ErrorState, EmptyState, NotAvailable } from "@/components/states";
import type { User, UserRole } from "@/lib/types";

export const Route = createFileRoute("/settings/team")({
  head: () => ({ meta: [{ title: "Team — CarbonOS Settings" }] }),
  component: TeamSettings,
});

const roleClass: Record<string, string> = {
  admin: "bg-bark text-cream",
  manager: "bg-clay text-cream",
  developer: "bg-sage-pale text-bark",
};

const TEAMS = ["Platform", "ML Engineering", "Backend", "Frontend", "Data", "Unassigned"];

function TeamSettings() {
  const { data, isLoading, isError, error, refetch } = useUsers();
  const addUser = useAddUser();
  const [invite, setInvite] = useState(false);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-display text-2xl">Teammates</h2>
          <p className="text-sm text-muted-foreground">Manage roles and team assignment.</p>
        </div>
        <button
          onClick={() => setInvite(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-bark text-cream px-4 py-2 text-sm hover:bg-bark/90 shadow-soft"
        >
          <UserPlus className="h-4 w-4" /> Add teammate
        </button>
      </div>

      {isLoading ? (
        <LoadingState />
      ) : isError ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data || data.users.length === 0 ? (
        <EmptyState
          title="No teammates yet"
          description="Add your first teammate to assign roles and teams."
        />
      ) : (
        <div className="rounded-2xl bg-card border border-border shadow-soft overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="text-left px-5 py-3">Name</th>
                <th className="text-left px-5 py-3">Email</th>
                <th className="text-left px-5 py-3">Role</th>
                <th className="text-left px-5 py-3">Team</th>
              </tr>
            </thead>
            <tbody>
              {data.users.map((m) => (
                <TeammateRow key={m.email} user={m} teams={TEAMS} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-4">
        <NotAvailable note="This list is the backend users store (roles/teams for reporting), not Supabase Auth accounts — unifying them (and removing a teammate) needs a service-role admin endpoint. Flagged as a backend task." />
      </div>

      <AnimatePresence>
        {invite && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-bark/40 backdrop-blur-sm p-4"
            onClick={() => setInvite(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-card border border-border shadow-lift p-6"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-display text-xl">Add teammate</h3>
                <button
                  onClick={() => setInvite(false)}
                  className="p-1.5 rounded-md hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <AddTeammateForm
                teams={TEAMS}
                pending={addUser.isPending}
                error={addUser.error}
                onSubmit={(input) => addUser.mutate(input, { onSuccess: () => setInvite(false) })}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function TeammateRow({ user, teams }: { user: User; teams: string[] }) {
  const addUser = useAddUser();
  const update = (patch: Partial<Pick<User, "role" | "team">>) =>
    addUser.mutate({
      email: user.email,
      name: user.name,
      role: patch.role ?? user.role,
      team: patch.team ?? user.team,
    });

  return (
    <tr className="border-t border-border hover:bg-secondary/20">
      <td className="px-5 py-3 font-medium">{user.name}</td>
      <td className="px-5 py-3 text-muted-foreground">{user.email}</td>
      <td className="px-5 py-3">
        <select
          value={user.role}
          disabled={addUser.isPending}
          onChange={(e) => update({ role: e.target.value as UserRole })}
          className={`text-xs rounded-full px-2 py-1 border-0 ${roleClass[user.role]}`}
        >
          <option value="admin">admin</option>
          <option value="manager">manager</option>
          <option value="developer">developer</option>
        </select>
      </td>
      <td className="px-5 py-3">
        <select
          value={user.team}
          disabled={addUser.isPending}
          onChange={(e) => update({ team: e.target.value })}
          className="text-xs rounded-md border border-border bg-background px-2 py-1"
        >
          {teams.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </td>
    </tr>
  );
}

function AddTeammateForm({
  teams,
  pending,
  error,
  onSubmit,
}: {
  teams: string[];
  pending: boolean;
  error: unknown;
  onSubmit: (input: { email: string; role: UserRole; team: string }) => void;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("developer");
  const [team, setTeam] = useState(teams[0]);

  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (email) onSubmit({ email, role, team });
      }}
    >
      <label className="block">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">Email</span>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="new@company.com"
          className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sage"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">Role</span>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="developer">Developer</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">Team</span>
          <select
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {teams.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error != null && (
        <p className="text-xs text-danger">
          {error instanceof Error ? error.message : "Failed to add teammate."}
        </p>
      )}
      <button
        disabled={pending}
        className="w-full rounded-lg bg-bark text-cream py-2.5 text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Add teammate
      </button>
    </form>
  );
}
