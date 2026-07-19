import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { UserPlus, X } from "lucide-react";
import { teamMembers } from "@/lib/mockData";

export const Route = createFileRoute("/settings/team")({
  head: () => ({ meta: [{ title: "Team — CarbonOS Settings" }] }),
  component: TeamSettings,
});

const roleClass: Record<string, string> = {
  admin: "bg-bark text-cream",
  manager: "bg-clay text-cream",
  developer: "bg-sage-pale text-bark",
};

function TeamSettings() {
  const [invite, setInvite] = useState(false);
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-display text-2xl">Teammates</h2>
          <p className="text-sm text-muted-foreground">Manage roles and team assignment.</p>
        </div>
        <button onClick={() => setInvite(true)} className="inline-flex items-center gap-2 rounded-lg bg-bark text-cream px-4 py-2 text-sm hover:bg-bark/90 shadow-soft">
          <UserPlus className="h-4 w-4" /> Invite teammate
        </button>
      </div>
      <div className="rounded-2xl bg-card border border-border shadow-soft overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/40 text-xs uppercase tracking-wider text-muted-foreground">
            <tr><th className="text-left px-5 py-3">Name</th><th className="text-left px-5 py-3">Email</th><th className="text-left px-5 py-3">Role</th><th className="text-left px-5 py-3">Team</th></tr>
          </thead>
          <tbody>
            {teamMembers.map((m) => (
              <tr key={m.email} className="border-t border-border hover:bg-secondary/20">
                <td className="px-5 py-3 font-medium">{m.name}</td>
                <td className="px-5 py-3 text-muted-foreground">{m.email}</td>
                <td className="px-5 py-3">
                  <select defaultValue={m.role} className={`text-xs rounded-full px-2 py-1 border-0 ${roleClass[m.role]}`}>
                    <option>admin</option><option>manager</option><option>developer</option>
                  </select>
                </td>
                <td className="px-5 py-3">
                  <select defaultValue={m.team} className="text-xs rounded-md border border-border bg-background px-2 py-1">
                    <option>ML Engineering</option><option>Backend</option><option>Frontend</option><option>Data</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <AnimatePresence>
        {invite && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-bark/40 backdrop-blur-sm p-4"
            onClick={() => setInvite(false)}>
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-card border border-border shadow-lift p-6">
              <div className="flex items-center justify-between">
                <h3 className="text-display text-xl">Invite teammate</h3>
                <button onClick={() => setInvite(false)} className="p-1.5 rounded-md hover:bg-muted"><X className="h-4 w-4" /></button>
              </div>
              <form className="mt-4 space-y-4" onSubmit={(e) => { e.preventDefault(); setInvite(false); }}>
                <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Email</span>
                  <input type="email" placeholder="new@acme.ai" className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-sage" /></label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Role</span>
                    <select className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"><option>Developer</option><option>Manager</option><option>Admin</option></select></label>
                  <label className="block"><span className="text-xs uppercase tracking-wider text-muted-foreground">Team</span>
                    <select className="mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"><option>ML Engineering</option><option>Backend</option><option>Frontend</option><option>Data</option></select></label>
                </div>
                <button className="w-full rounded-lg bg-bark text-cream py-2.5 text-sm font-medium">Send invite</button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
