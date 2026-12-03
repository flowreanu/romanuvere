// temporar: diagnostic YouTube live
export default async function handler(req, res) {
  const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
  const out = {};
  for (const [k, u] of [["live", "https://www.youtube.com/@Romanu/live"], ["watch", "https://www.youtube.com/watch?v=" + (req.query.v || "3pAyE9_dDeQ")]]) {
    try {
      const r = await fetch(u, { headers: { "user-agent": UA, "accept-language": "ro-RO,ro;q=0.9,en;q=0.8", cookie: "CONSENT=YES+cb; SOCS=CAI" } });
      const h = await r.text();
      out[k] = { status: r.status, finalUrl: r.url, len: h.length,
        canonical: (h.match(/<link rel="canonical"[^>]*>/) || [])[0],
        flags: [...new Set(h.match(/"(isLiveNow|isLive|isLiveContent|isUpcoming)":\s*\w+/g) || [])],
        title: (h.match(/<title>([^<]*)/) || [])[1],
        badge: (h.match(/BADGE_STYLE_TYPE_LIVE_NOW/) || [])[0] || null,
        ctx: (() => { const i = h.indexOf('"isLive":true'); return i < 0 ? null : h.slice(Math.max(0, i - 700), i + 300); })(),
        vd: (() => { const i = h.indexOf('"videoDetails"'); return i < 0 ? null : h.slice(i, i + 900); })(),
        vids: [...new Set(h.match(/"videoId":"[\w-]{11}"/g) || [])].slice(0, 5),
        ogt: (h.match(/<meta (?:name|property)="(?:og:)?title" content="([^"]*)"/) || [])[1] || null };
    } catch (e) { out[k] = { err: String(e) }; }
  }
  res.setHeader("cache-control", "no-store");
  res.json(out);
}
