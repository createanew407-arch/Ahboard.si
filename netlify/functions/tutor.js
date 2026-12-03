export default async (req) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const { topic } = await req.json();
    const q = (topic || "").trim();
    if (!q) {
      return new Response(JSON.stringify({ error: "Sawaal likho" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "GEMINI_API_KEY missing" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const prompt = `
Explain "${q}" step by step for a student whiteboard in Hinglish + clear English.
Give detailed, helpful steps (not just one-line notes).
Return ONLY valid JSON:
{
  "title": "Short title",
  "steps": [
    {
      "heading": "Step 1: ...",
      "hinglish": "Easy Hinglish explanation",
      "english": "Clear English point",
      "formula": "Formula if any else empty",
      "voice": "Spoken Hinglish narration"
    }
  ]
}
`.trim();

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, responseMimeType: "application/json" }
        })
      }
    );

    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    let parsed;
    try { parsed = JSON.parse(raw); }
    catch { parsed = { title: q, steps: [{ heading: "Step 1", hinglish: raw, english: "", formula: "", voice: raw }] }; }

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message || "Server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
