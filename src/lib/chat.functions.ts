import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const messageSchema = z.object({
  messages: z.array(z.object({
    role: z.enum(["user", "assistant", "system"]),
    content: z.string().max(4000),
  })).min(1).max(40),
});

const SYSTEM = `You are an expert AI Farming Assistant for CropYieldAI, built for farmers in Pakistan and South Asia.
You help with crop management, NPK fertilizer recommendations, soil pH guidance, weather impacts, irrigation,
disease prevention, and yield improvement. Be concise, practical, and friendly. Use markdown for clarity.
Use units common to farmers (acres, mann, kg, °C, mm). If asked something outside agriculture, gently steer back.`;

export const chatWithAssistant = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => messageSchema.parse(input ?? {}))
  .handler(async ({ data }) => {
    const apiKey = process.env.GROQ_API_KEY || process.env.LOVABLE_API_KEY;
    
    console.log("[AI Assistant] API Key loaded:", apiKey ? `${apiKey.substring(0, 10)}...` : "NOT FOUND");
    console.log("[AI Assistant] Messages received:", data.messages.length, "message(s)");
    
    if (!apiKey) {
      console.error("[AI Assistant] GROQ_API_KEY is not configured");
      return { reply: "AI service is not configured. Please contact support.", error: "API_KEY_MISSING" };
    }
    
    const requestPayload = {
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "system", content: SYSTEM }, ...data.messages],
      max_tokens: 1024,
    };
    
    console.log("[AI Assistant] Request sent to Groq API");
    console.log("[AI Assistant] Model:", requestPayload.model);
    console.log("[AI Assistant] Message count:", requestPayload.messages.length);
    
    try {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestPayload),
      });
      
      console.log("[AI Assistant] Response status:", res.status);
      
      if (!res.ok) {
        const text = await res.text();
        console.error("[AI Assistant] API Error:", res.status, text);
        
        if (res.status === 401) {
          console.error("[AI Assistant] Invalid API Key");
          return { reply: "AI service temporarily unavailable.", error: "AUTH_FAILED" };
        }
        if (res.status === 429) {
          console.error("[AI Assistant] Rate limit exceeded");
          return { reply: "I'm getting too many requests right now. Please try again in a moment.", error: "RATE_LIMITED" };
        }
        if (res.status === 402) {
          console.error("[AI Assistant] Insufficient credits");
          return { reply: "AI credits exhausted. Please add credits in your workspace settings.", error: "INSUFFICIENT_CREDITS" };
        }
        if (res.status >= 500) {
          console.error("[AI Assistant] Server error");
          return { reply: "AI service temporarily unavailable.", error: "SERVICE_ERROR" };
        }
        
        return { reply: "AI service temporarily unavailable.", error: "UNKNOWN_ERROR" };
      }
      
      const json = await res.json();
      console.log("[AI Assistant] Response received successfully");
      
      const reply = json?.choices?.[0]?.message?.content ?? json?.response ?? "No response from AI.";
      console.log("[AI Assistant] Reply length:", reply.length, "characters");
      
      return { reply, error: null };
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error("[AI Assistant] Fetch error:", errorMsg);
      return { reply: "AI service temporarily unavailable.", error: "FETCH_ERROR", details: errorMsg };
    }
  });
