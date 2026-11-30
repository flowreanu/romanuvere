const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const NEEDLE = "01a228e3";
export default async function handler(req, res) {
  const urls = [
    "https://kick.com/api/v2/channels/romanu/videos",
    "https://kick.com/api/v1/channels/romanu/videos",
    "https://web.kick.com/api/v1/channels/romanu/videos",
    "https://web.kick.com/api/v1/channels/8921658/videos",
    "https://kick.com/api/v1/video/b44c2e03-6c01-4056-b800-c0c78ceb7ef3",
    "https://kick.com/api/v2/video/b44c2e03-6c01-4056-b800-c0c78ceb7ef3",
    "https://kick.com/romanu/videos",
  ];
  const out = {};
  for (const u of urls) {
    try {
      const r = await fetch(u, { headers: { "user-agent": UA, accept: u.endsWith("/videos") && !u.includes("api") ? "text/html" : "application/json" } });
      const t = await r.text(); const i = t.indexOf(NEEDLE);
      out[u] = { status: r.status, len: t.length, found: i, ctx: i >= 0 ? t.slice(Math.max(0, i - 400), i + 200) : t.slice(0, 300) };
    } catch (e) { out[u] = String(e); }
  }
  res.json(out);
}
