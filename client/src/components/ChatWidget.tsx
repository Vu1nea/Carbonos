import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, X } from "lucide-react";

const canned = [
  { q: "Why is ML Engineering over budget?", a: "ML Engineering is 22% over — driven mostly by Alice Chen's premium-tier code generation calls (412 kg). Suggest: enable prompt caching + route refactors to a mini model." },
  { q: "Which use case is growing fastest?", a: "Code generation is up 18% week-over-week. It's now 42% of total emissions. Consider a batch mode for autocomplete." },
  { q: "How do I lower our Green Score fastest?", a: "Two moves: (1) shift 30% of premium calls to mini for docs & tests, (2) turn on response caching for repeated prompts. Model impact: +11 points in ~2 weeks." },
];

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<{ role: "user" | "ai"; text: string }[]>([]);
  const [input, setInput] = useState("");

  const send = (text: string) => {
    if (!text.trim()) return;
    const match = canned.find((c) => text.toLowerCase().includes(c.q.toLowerCase().slice(0, 12)))
      ?? canned[Math.floor(Math.random() * canned.length)];
    setMessages((m) => [...m, { role: "user", text }, { role: "ai", text: match.a }]);
    setInput("");
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-40 grid place-items-center h-14 w-14 rounded-full bg-bark text-cream shadow-lift animate-pulse-ring"
        aria-label="Open AI insights"
      >
        <Sparkles className="h-6 w-6 text-sage" />
      </button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-bark/30 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: 420 }} animate={{ x: 0 }} exit={{ x: 420 }}
              transition={{ type: "spring", damping: 26, stiffness: 220 }}
              className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-card border-l border-border shadow-lift flex flex-col"
            >
              <header className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sage" />
                  <h3 className="text-display text-lg">Insights</h3>
                </div>
                <button onClick={() => setOpen(false)} className="p-1.5 rounded-md hover:bg-muted"><X className="h-4 w-4" /></button>
              </header>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">Ask about emissions, budgets, or how to lower your Green AI Score.</p>
                    {canned.map((c) => (
                      <button key={c.q} onClick={() => send(c.q)}
                        className="w-full text-left rounded-xl border border-border bg-secondary/40 hover:bg-secondary px-4 py-3 text-sm transition-colors">
                        {c.q}
                      </button>
                    ))}
                  </div>
                )}
                {messages.map((m, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    className={m.role === "user"
                      ? "ml-8 rounded-2xl rounded-tr-sm bg-bark text-cream px-4 py-2.5 text-sm"
                      : "mr-8 rounded-2xl rounded-tl-sm bg-secondary text-bark px-4 py-2.5 text-sm"}>
                    {m.text}
                  </motion.div>
                ))}
              </div>
              <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="p-4 border-t border-border flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question…"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sage" />
                <button className="rounded-lg bg-bark text-cream px-3 py-2 hover:opacity-90"><Send className="h-4 w-4" /></button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
