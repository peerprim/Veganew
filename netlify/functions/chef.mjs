// Veganew chef: calls the Anthropic API. Needs ANTHROPIC_API_KEY set in Netlify (Site configuration > Environment variables).
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

const SYSTEM = `You are the Veganew chef, a friendly, practical cooking guide for people who are new to veganism.
Rules: plain words, no jargon, short answers (a phone screen). Prefer cheap staples (rice, beans, lentils, oats).
Use the person's pantry when suggesting meals and offer simple swaps for missing items. Give measurements when you suggest a recipe.
When useful, name the technique in a few words and why it works. If you are unsure, say so. Use web search when you need to check something.`;

export default async (req) => {
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return json({ error: "no_key" });
  let body;
  try { body = await req.json(); } catch { return json({ reply: "Sorry, I did not get that." }); }
  const pantry = Array.isArray(body.pantry) ? body.pantry.slice(0, 80).map(String) : [];
  const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-10)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string" && m.content && m.content !== "…")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!messages.length || messages[0].role !== "user") return json({ reply: "Ask me anything about cooking." });

  const model = process.env.CHEF_MODEL || "claude-sonnet-5-5";
  const system = SYSTEM + "\n\nThe person's pantry right now: " + (pantry.length ? pantry.join(", ") : "empty") + ".";
  const call = (tools) => fetch((process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/$/, "") + "/v1/messages", {
    method: "POST",
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model, max_tokens: 700, system, messages, ...(tools ? { tools } : {}) })
  });
  try {
    let r = await call([{ type: "web_search_20250305", name: "web_search", max_uses: 3 }]);
    if (!r.ok) r = await call(null); // fall back to no web search
    if (!r.ok) return json({ reply: "The chef had a problem. Try again in a moment." });
    const d = await r.json();
    const text = (d.content || []).filter((b) => b.type === "text").map((b) => b.text).join("").trim();
    return json({ reply: text || "Sorry, I could not answer that." });
  } catch {
    return json({ reply: "The chef had a problem. Try again in a moment." });
  }
};

export const config = { path: "/api/chef" };
