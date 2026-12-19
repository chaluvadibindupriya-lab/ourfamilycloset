// Supabase Edge Function: identify
//
// Takes a photo (base64) plus a prompt describing what to extract, calls the
// Anthropic API with vision, and returns Claude's JSON answer.
//
// Deploy:
//   supabase functions deploy identify
//   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
//
// The function requires a signed-in Supabase user (checked via the request's
// Authorization bearer token) so a stranger who finds your site's URL can't
// run up your Anthropic bill. It never exposes the API key to the browser.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const ANTHROPIC_API_KEY = Deno.env.get("ANTHROPIC_API_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
// Edge functions get this automatically; it's the project's own anon key.
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "content-type": "application/json" },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "bad_request" }, 405);

  if (!ANTHROPIC_API_KEY) return json({ error: "not_configured" }, 500);

  // --- require a signed-in Supabase user ---
  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  if (!jwt) return json({ error: "not_granted" }, 401);

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: userData, error: userErr } = await supabase.auth.getUser(jwt);
  if (userErr || !userData?.user) return json({ error: "not_granted" }, 401);

  // --- parse the request ---
  let body: { prompt?: string; image_base64?: string; media_type?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "bad_request" }, 400);
  }
  const { prompt, image_base64, media_type } = body || {};
  if (!prompt || !image_base64) return json({ error: "bad_request" }, 400);

  // --- call Claude ---
  let resp: Response;
  try {
    resp = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 1024,
        temperature: 0,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "image",
                source: {
                  type: "base64",
                  media_type: media_type || "image/jpeg",
                  data: image_base64,
                },
              },
              { type: "text", text: prompt },
            ],
          },
        ],
      }),
    });
  } catch (e) {
    return json({ error: "upstream_error", detail: String(e) }, 502);
  }

  if (resp.status === 429) return json({ error: "rate_limited" }, 429);
  if (!resp.ok) {
    const detail = await resp.text().catch(() => "");
    return json({ error: "upstream_error", detail }, 502);
  }

  const data = await resp.json();
  const text = (data.content || [])
    .map((b: { text?: string }) => b.text || "")
    .join("");

  let parsed: unknown;
  try {
    const match = text.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(match ? match[0] : text);
  } catch {
    return json({ error: "parse_error", raw: text }, 502);
  }

  return json(parsed, 200);
});
