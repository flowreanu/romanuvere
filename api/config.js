// GET: config-ul site-ului (giveaway-uri + link-uri). POST: salvare din /admin (cere parola).
import { put, list } from "@vercel/blob";
import DEF from "./_default.js";
import { authed } from "./_auth.js";

const KEY = "site/config.json";

async function read() {
  try {
    const { blobs } = await list({ prefix: KEY, limit: 1 });
    if (!blobs.length) return null;
    const r = await fetch(blobs[0].url + "?t=" + Date.now(), { cache: "no-store" });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

function sanitize(c) {
  const s = (v, n = 400) => (v == null ? "" : String(v).slice(0, n));
  const url = (v) => { v = s(v, 1000).trim(); return /^(https?:\/\/|\/)/i.test(v) ? v : ""; };
  const out = { v: 1, updatedAt: new Date().toISOString(), giveaways: [], links: {} };
  for (const g of (Array.isArray(c.giveaways) ? c.giveaways : []).slice(0, 12)) {
    out.giveaways.push({
      id: s(g.id, 40) || Math.random().toString(36).slice(2, 10),
      active: g.active !== false,
      big: !!g.big,
      partner: ["hellcase", "upgrader", "other"].includes(g.partner) ? g.partner : "other",
      partnerName: s(g.partnerName, 40), color: /^#[0-9a-f]{6}$/i.test(g.color || "") ? g.color : "",
      title: s(g.title, 80), url: url(g.url), rulesUrl: url(g.rulesUrl),
      endsAt: isNaN(Date.parse(g.endsAt)) ? "" : new Date(g.endsAt).toISOString(),
      participants: s(g.participants, 12), total: s(g.total, 16), currency: s(g.currency, 4) || "$", winner: s(g.winner, 60),
      prizes: (Array.isArray(g.prizes) ? g.prizes : []).slice(0, 8).map((p) => ({
        name: s(p.name, 60), skin: s(p.skin, 60), wear: s(p.wear, 4), rarity: s(p.rarity, 12), value: s(p.value, 16), img: url(p.img),
      })),
      reqs: (Array.isArray(g.reqs) ? g.reqs : []).slice(0, 6).map((q) => ({ text: s(q.text, 40), hl: s(q.hl, 40), copy: s(q.copy, 80) })),
    });
  }
  const L = c.links || {};
  for (const k of Object.keys(DEF.links)) {
    const v = L[k] ?? DEF.links[k];
    out.links[k] = ["hellcaseCode", "crosshair", "res", "mouse", "email"].includes(k) ? s(v, 120) : (url(v) || DEF.links[k]);
  }
  return out;
}

export default async function handler(req, res) {
  if (req.method === "GET") {
    const c = (await read()) || DEF;
    res.setHeader("cache-control", "public, s-maxage=10, stale-while-revalidate=60");
    return res.json(c);
  }
  if (req.method === "POST") {
    res.setHeader("cache-control", "no-store");
    if (!(await authed(req))) return res.status(401).json({ error: "Parolă greșită" });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
    if (body.action === "login") return res.json({ ok: true, config: (await read()) || DEF });
    if (body.action === "save") {
      const clean = sanitize(body.config || {});
      await put(KEY, JSON.stringify(clean), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json", cacheControlMaxAge: 60 });
      return res.json({ ok: true, config: clean });
    }
    return res.status(400).json({ error: "acțiune necunoscută" });
  }
  res.status(405).end();
}
