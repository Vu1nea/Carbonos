import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Leaf, Terminal, Cloud, Upload, ArrowRight, Sparkles, Gauge, Wallet } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CarbonOS — Carbon tracking for AI coding tools" },
      {
        name: "description",
        content:
          "Measure, budget, and reduce the carbon footprint of Claude Code, Copilot, and every AI coding call your team makes.",
      },
      { property: "og:title", content: "CarbonOS — Carbon tracking for AI coding tools" },
      {
        property: "og:description",
        content: "Measure, budget, and reduce the carbon footprint of AI coding tools.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen hero-bg">
      <header className="max-w-6xl mx-auto flex items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2">
          <span className="grid place-items-center h-9 w-9 rounded-xl bg-bark text-cream">
            <Leaf className="h-5 w-5 text-sage animate-leaf-drift" />
          </span>
          <span className="text-display text-xl font-semibold text-bark">CarbonOS</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link to="/login" className="rounded-lg px-4 py-2 text-bark hover:bg-bark/5">
            Sign in
          </Link>
          <Link
            to="/signup"
            className="rounded-lg bg-bark text-cream px-4 py-2 hover:bg-bark/90 shadow-soft"
          >
            Get started
          </Link>
        </nav>
      </header>

      <section className="max-w-6xl mx-auto px-6 pt-16 pb-24 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full bg-sage-pale border border-sage/40 px-3 py-1 text-xs text-bark"
          >
            <Sparkles className="h-3 w-3" /> New — Claude Code OpenTelemetry connector
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="text-display text-5xl md:text-6xl leading-[1.05] mt-5 text-bark"
          >
            The carbon cost of your AI,{" "}
            <em className="text-clay not-italic">measured in kilograms.</em>
          </motion.h1>
          <p className="mt-5 text-lg text-bark/70 max-w-lg">
            CarbonOS turns every Claude Code, Copilot, and API call into a line item — kg CO₂e per
            developer, per team, per use case.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/signup"
              className="inline-flex items-center gap-2 rounded-lg bg-bark text-cream px-5 py-3 text-sm font-medium hover:bg-bark/90 shadow-lift"
            >
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-lg border border-bark/20 bg-card px-5 py-3 text-sm font-medium hover:bg-secondary/40"
            >
              See a live dashboard
            </Link>
          </div>
          <div className="mt-10 flex items-center gap-6 text-xs text-bark/60">
            <div>SOC 2 ready</div>
            <div>·</div>
            <div>CSRD-aligned reports</div>
            <div>·</div>
            <div>Self-hostable</div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="relative"
        >
          <div className="rounded-3xl bg-card border border-border p-6 shadow-lift grain">
            <div className="flex items-center justify-between">
              <div className="text-xs uppercase tracking-wider text-muted-foreground">
                Example dashboard
              </div>
              <span className="rounded-full bg-muted text-muted-foreground text-[10px] px-2 py-0.5">
                PREVIEW
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <div className="text-display text-6xl font-semibold text-bark">
                1,284<span className="text-clay">.6</span>
              </div>
              <div className="text-sm text-muted-foreground">kg CO₂e</div>
            </div>
            <div className="mt-1 text-xs text-clay">↑ 12.4% vs previous 30 days</div>
            <div className="mt-6 h-24 rounded-xl overflow-hidden relative">
              <svg viewBox="0 0 300 100" className="w-full h-full">
                <defs>
                  <linearGradient id="lg" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="oklch(0.771 0.104 122)" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="oklch(0.771 0.104 122)" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.8, ease: "easeOut" }}
                  d="M0,60 C40,50 60,30 90,45 C130,65 160,25 190,35 C220,45 250,20 300,30"
                  stroke="oklch(0.415 0.028 55)"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M0,60 C40,50 60,30 90,45 C130,65 160,25 190,35 C220,45 250,20 300,30 L300,100 L0,100 Z"
                  fill="url(#lg)"
                />
              </svg>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                { label: "Green Score", value: "72", icon: Gauge },
                { label: "Teams over", value: "2 / 4", icon: Wallet },
                { label: "Top emitter", value: "ML Eng", icon: Leaf },
              ].map((k) => (
                <div key={k.label} className="rounded-xl bg-secondary/50 p-3">
                  <k.icon className="h-4 w-4 text-clay" />
                  <div className="text-display text-xl mt-1">{k.value}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {k.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="pointer-events-none absolute -z-10 -top-8 -right-8 h-64 w-64 rounded-full bg-sage/30 blur-3xl" />
        </motion.div>
      </section>

      <section className="bg-card border-y border-border">
        <div className="max-w-6xl mx-auto px-6 py-20">
          <h2 className="text-display text-3xl md:text-4xl text-bark max-w-xl">
            Three ways to plug in. Zero code required for two of them.
          </h2>
          <div className="mt-10 grid md:grid-cols-3 gap-5">
            {[
              {
                icon: Terminal,
                title: "Claude Code (OTel)",
                body: "Drop two env vars into Claude Code. We autodetect models, tokens, and use case.",
              },
              {
                icon: Cloud,
                title: "Generic API",
                body: "One POST endpoint. Works with Copilot, Cursor, or a custom LLM proxy.",
              },
              {
                icon: Upload,
                title: "CSV upload",
                body: "Bulk historical import for CSRD audits. Drop a file, get a report.",
              },
            ].map((c, i) => (
              <motion.div
                key={c.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="rounded-2xl border border-border p-6 hover:shadow-lift transition-shadow bg-background"
              >
                <div className="grid place-items-center h-11 w-11 rounded-xl bg-sage-pale text-bark">
                  <c.icon className="h-5 w-5" />
                </div>
                <h3 className="text-display text-xl mt-4">{c.title}</h3>
                <p className="text-sm text-muted-foreground mt-2">{c.body}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <footer className="max-w-6xl mx-auto px-6 py-10 flex flex-wrap justify-between text-xs text-bark/60">
        <div>© 2026 CarbonOS</div>
        <div className="flex gap-5">
          <Link to="/login">Sign in</Link>
          <Link to="/signup">Sign up</Link>
        </div>
      </footer>
    </div>
  );
}
