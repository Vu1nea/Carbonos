import { useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, X, Loader2 } from "lucide-react";
import { useChat } from "@/hooks/api";

/** Split a line into inline nodes, handling **bold** and `code`. */
function renderInline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-bark">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-bark/10 px-1 py-0.5 text-[12px] font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

/** Minimal markdown renderer for AI replies: paragraphs, bullets, bold, code. */
function MarkdownLite({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = (key: string) => {
    if (!bullets.length) return;
    const items = bullets;
    bullets = [];
    blocks.push(
      <ul key={key} className="list-disc pl-5 space-y-1 my-1.5">
        {items.map((b, i) => (
          <li key={i}>{renderInline(b)}</li>
        ))}
      </ul>,
    );
  };

  text.split("\n").forEach((raw, i) => {
    const line = raw.trim();
    const bullet = line.match(/^[-*]\s+(.*)$/);
    if (bullet) {
      bullets.push(bullet[1]);
    } else {
      flushBullets(`ul-${i}`);
      if (line) {
        blocks.push(
          <p key={`p-${i}`} className="my-1">
            {renderInline(line)}
          </p>,
        );
      }
    }
  });
  flushBullets("ul-end");

  return <div>{blocks}</div>;
}

const suggestions = [
  "How do I lower our emissions fastest?",
  "Which model is driving the most CO₂e?",
  "Which use case should we optimize first?",
];

type Message = { role: "user" | "ai"; text: string };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const chat = useChat();

  const send = (text: string) => {
    const q = text.trim();
    if (!q || chat.isPending) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    chat.mutate(q, {
      onSuccess: (res) => setMessages((m) => [...m, { role: "ai", text: res.reply }]),
      onError: (err) =>
        setMessages((m) => [
          ...m,
          {
            role: "ai",
            text: err instanceof Error ? `Sorry — ${err.message}` : "Sorry, something went wrong.",
          },
        ]),
    });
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
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-bark/30 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: 420 }}
              animate={{ x: 0 }}
              exit={{ x: 420 }}
              transition={{ type: "spring", damping: 26, stiffness: 220 }}
              className="fixed right-0 top-0 z-50 h-full w-full max-w-md bg-card border-l border-border shadow-lift flex flex-col"
            >
              <header className="flex items-center justify-between px-5 py-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sage" />
                  <h3 className="text-display text-lg">Insights</h3>
                </div>
                <button onClick={() => setOpen(false)} className="p-1.5 rounded-md hover:bg-muted">
                  <X className="h-4 w-4" />
                </button>
              </header>
              <div className="flex-1 overflow-y-auto p-5 space-y-3">
                {messages.length === 0 && (
                  <div className="space-y-3">
                    <p className="text-sm text-muted-foreground">
                      Ask about emissions, budgets, or how to lower your Green AI Score.
                    </p>
                    {suggestions.map((q) => (
                      <button
                        key={q}
                        onClick={() => send(q)}
                        className="w-full text-left rounded-xl border border-border bg-secondary/40 hover:bg-secondary px-4 py-3 text-sm transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                {messages.map((m, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={
                      m.role === "user"
                        ? "ml-8 rounded-2xl rounded-tr-sm bg-bark text-cream px-4 py-2.5 text-sm whitespace-pre-wrap"
                        : "mr-8 rounded-2xl rounded-tl-sm bg-secondary text-bark px-4 py-2.5 text-sm leading-relaxed"
                    }
                  >
                    {m.role === "user" ? m.text : <MarkdownLite text={m.text} />}
                  </motion.div>
                ))}
                {chat.isPending && (
                  <div className="mr-8 rounded-2xl rounded-tl-sm bg-secondary text-bark px-4 py-2.5 text-sm inline-flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Thinking…
                  </div>
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(input);
                }}
                className="p-4 border-t border-border flex gap-2"
              >
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a question…"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-sage"
                />
                <button
                  disabled={chat.isPending}
                  className="rounded-lg bg-bark text-cream px-3 py-2 hover:opacity-90 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
