import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useServerFn } from "@tanstack/react-start";
import { Send, Bot, User, Loader2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { chatWithAssistant } from "@/lib/chat.functions";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [{ title: "AI Assistant — CropYieldAI" }] }),
  component: AssistantPage,
});

type Msg = { role: "user" | "assistant"; content: string };

const WELCOME = `Hello 👋

I am your **AI Farming Assistant**. Ask me about:

- 🌱 Crop management
- 🧪 Fertilizers & NPK values
- 🌧️ Weather impacts
- 📈 Yield improvement
- 🦠 Disease prevention`;

function AssistantPage() {
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: WELCOME }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatFn = useServerFn(chatWithAssistant);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: text }];
    setMessages(next); 
    setInput(""); 
    setLoading(true);
    
    console.log("[Frontend] Request sent to AI Assistant");
    
    try {
      const r = await chatFn({ data: { messages: next.map(m => ({ role: m.role, content: m.content })) } });
      console.log("[Frontend] Response received from AI Assistant");
      console.log("[Frontend] Error status:", r.error);
      
      const reply = r.reply || "No response received.";
      setMessages([...next, { role: "assistant", content: reply }]);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error("[Frontend] API error:", errorMsg);
      setMessages([...next, { role: "assistant", content: "AI service temporarily unavailable." }]);
    } finally { 
      setLoading(false); 
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 h-[calc(100vh-72px)] flex flex-col">
      <h1 className="text-2xl font-bold mb-4 flex items-center gap-2"><Bot className="text-primary" /> AI Farming Assistant</h1>
      <div className="flex-1 glass rounded-2xl overflow-hidden flex flex-col">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && <div className="size-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0"><Bot className="size-4 text-primary" /></div>}
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                  <div className="prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1"><ReactMarkdown>{m.content}</ReactMarkdown></div>
                </div>
                {m.role === "user" && <div className="size-8 rounded-full bg-accent flex items-center justify-center shrink-0"><User className="size-4" /></div>}
              </motion.div>
            ))}
          </AnimatePresence>
          {loading && (
            <div className="flex gap-3"><div className="size-8 rounded-full bg-primary/15 flex items-center justify-center"><Bot className="size-4 text-primary" /></div>
              <div className="bg-card border rounded-2xl px-4 py-3 flex gap-1">
                <span className="size-2 rounded-full bg-primary animate-bounce" />
                <span className="size-2 rounded-full bg-primary animate-bounce [animation-delay:120ms]" />
                <span className="size-2 rounded-full bg-primary animate-bounce [animation-delay:240ms]" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <form onSubmit={send} className="border-t p-3 flex gap-2">
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about crops, fertilizer, NPK…" disabled={loading} />
          <Button type="submit" size="icon" disabled={loading || !input.trim()}>
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
          </Button>
        </form>
      </div>
    </div>
  );
}
