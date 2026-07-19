import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Leaf, Copy, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import { Field, PrimaryButton } from "@/components/AuthShell";
import { API_BASE_URL } from "@/lib/config";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/onboarding")({
  head: () => ({ meta: [{ title: "Get started — CarbonOS" }] }),
  component: Onboarding,
});

const steps = ["Org setup", "Connect Claude Code", "First event", "Success"];

function Onboarding() {
  const [step, setStep] = useState(0);
  const [copied, setCopied] = useState(false);
  const [org, setOrg] = useState("");
  const [team, setTeam] = useState("");

  // Persist org/team into the Supabase user's metadata (best-effort — a session
  // exists here after signup unless email confirmation is pending).
  const saveOrgAndContinue = async () => {
    const data: Record<string, string> = {};
    if (team.trim()) data.team = team.trim();
    if (org.trim()) data.org = org.trim();
    if (Object.keys(data).length) {
      try {
        await supabase.auth.updateUser({ data });
      } catch {
        /* no session yet (email confirmation) — metadata can be set later */
      }
    }
    setStep(1);
  };
  const envBlock = `export CLAUDE_CODE_ENABLE_TELEMETRY=1
export OTEL_LOGS_EXPORTER=otlp
export OTEL_EXPORTER_OTLP_PROTOCOL=http/json
export OTEL_EXPORTER_OTLP_ENDPOINT=${API_BASE_URL}
export OTEL_RESOURCE_ATTRIBUTES=team=Backend,developer_name=You`;

  return (
    <div className="min-h-screen hero-bg flex flex-col">
      <header className="max-w-3xl w-full mx-auto flex items-center gap-2 px-6 py-6">
        <span className="grid place-items-center h-9 w-9 rounded-xl bg-bark text-cream">
          <Leaf className="h-5 w-5 text-sage animate-leaf-drift" />
        </span>
        <span className="text-display text-lg font-semibold text-bark">CarbonOS</span>
      </header>
      <main className="flex-1 flex items-center">
        <div className="max-w-2xl w-full mx-auto px-6 py-10">
          <ol className="flex items-center gap-2 mb-8">
            {steps.map((s, i) => (
              <li key={s} className="flex-1">
                <div
                  className={`h-1.5 rounded-full ${i <= step ? "bg-sage" : "bg-bark/10"} transition-colors`}
                />
                <div
                  className={`mt-2 text-xs ${i === step ? "text-bark font-medium" : "text-muted-foreground"}`}
                >
                  {s}
                </div>
              </li>
            ))}
          </ol>

          <div className="rounded-3xl bg-card border border-border shadow-lift p-8 min-h-[380px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={step}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3 }}
              >
                {step === 0 && (
                  <>
                    <h2 className="text-display text-2xl">Set up your organization</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      You can rename or add more teams later.
                    </p>
                    <div className="mt-6 space-y-4">
                      <Field
                        label="Organization name"
                        placeholder="Acme AI"
                        value={org}
                        onChange={(e) => setOrg(e.target.value)}
                      />
                      <Field
                        label="First team"
                        placeholder="ML Engineering"
                        value={team}
                        onChange={(e) => setTeam(e.target.value)}
                      />
                    </div>
                    <div className="mt-8">
                      <PrimaryButton onClick={saveOrgAndContinue}>Continue</PrimaryButton>
                    </div>
                  </>
                )}
                {step === 1 && (
                  <>
                    <h2 className="text-display text-2xl">Point Claude Code at CarbonOS</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Paste these two environment variables where you run Claude Code.
                    </p>
                    <div className="mt-5 rounded-xl bg-bark text-cream p-4 font-mono text-xs relative">
                      <pre className="whitespace-pre-wrap leading-relaxed">{envBlock}</pre>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(envBlock);
                          setCopied(true);
                          setTimeout(() => setCopied(false), 1400);
                        }}
                        className="absolute top-3 right-3 inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-md bg-cream/10 hover:bg-cream/20"
                      >
                        {copied ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 text-sage" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <div className="mt-8">
                      <PrimaryButton onClick={() => setStep(2)}>I've added it</PrimaryButton>
                    </div>
                  </>
                )}
                {step === 2 && (
                  <>
                    <h2 className="text-display text-2xl">Listening for your first event…</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                      Trigger any Claude Code call. This usually happens in under a minute.
                    </p>
                    <div className="mt-8 flex flex-col items-center py-8">
                      <div className="relative">
                        <span className="absolute inset-0 rounded-full animate-pulse-ring" />
                        <div className="relative grid place-items-center h-24 w-24 rounded-full bg-bark text-cream">
                          <Loader2 className="h-8 w-8 text-sage animate-spin" />
                        </div>
                      </div>
                      <div className="mt-6 text-sm font-mono text-muted-foreground">
                        waiting for telemetry…
                      </div>
                      <button
                        onClick={() => setStep(3)}
                        className="mt-6 text-xs text-clay underline underline-offset-2"
                      >
                        Skip · use demo data
                      </button>
                    </div>
                  </>
                )}
                {step === 3 && (
                  <>
                    <motion.div
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ type: "spring", damping: 12 }}
                      className="grid place-items-center h-16 w-16 rounded-full bg-sage text-bark mx-auto"
                    >
                      <CheckCircle2 className="h-8 w-8" />
                    </motion.div>
                    <h2 className="text-display text-2xl mt-5 text-center">You're live</h2>
                    <p className="text-sm text-muted-foreground text-center mt-2">
                      142 events received in the last minute. Your dashboard is ready.
                    </p>
                    <div className="mt-8">
                      <Link to="/dashboard">
                        <PrimaryButton>
                          Open dashboard <ArrowRight className="inline h-4 w-4 ml-1" />
                        </PrimaryButton>
                      </Link>
                    </div>
                  </>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </main>
    </div>
  );
}
