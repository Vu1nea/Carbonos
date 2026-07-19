import type { ReactNode } from "react";
import { motion } from "framer-motion";
import { Calendar } from "lucide-react";

export function DetailShell({
  title, description, sidebarTitle, sidebarBody, children,
}: {
  title: string;
  description?: string;
  sidebarTitle: string;
  sidebarBody: ReactNode;
  children: ReactNode;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
      <header className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-display text-3xl md:text-4xl">{title}</h1>
          {description && <p className="text-muted-foreground mt-1 max-w-xl">{description}</p>}
        </div>
        <button className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm shadow-soft hover:bg-secondary/50">
          <Calendar className="h-4 w-4" /> Last 30 days
        </button>
      </header>
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6 min-w-0">{children}</div>
        <aside className="space-y-4">
          <div className="rounded-2xl bg-card border border-border p-5 shadow-soft grain">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">What drives this</div>
            <h3 className="text-display text-lg mt-1">{sidebarTitle}</h3>
            <div className="mt-3 text-sm text-foreground/80 space-y-2">{sidebarBody}</div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
