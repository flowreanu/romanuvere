// Verifică dacă Romanu e live pe Kick, YouTube și TikTok — fără chei API.
// Rezultatul e ținut în cache-ul Vercel 60s, deci platformele primesc ~1 request/minut, oricâți vizitatori ar fi.

const KICK = "romanu";
const YT_HANDLE = "Romanu";
const TIKTOK = "romanuvere";
const YT_CHANNEL = "UCH0rcvcBFcmENkTnAXAroBw";

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const HDR = { "user-agent": UA, "accept-language": "ro-RO,ro;q=0.9,en;q=0.8" };

async function get(url, opts = {}, ms = 6000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    return await fetch(url, { ...opts, headers: { ...HDR, ...(opts.headers || {}) }, signal: ctl.signal, redirect: "follow" });
  } finally { clearTimeout(t); }
}

const num = (v) => (v == null || v === "" ? null : Number(String(v).replace(/[^\d]/g, "")) || null);
const clean = (t) => t && t.replace(/![\w-]+/g, "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "").replace(/\s{2,}/g, " ").replace(/[\s\-–|]+$/, "").trim();
const decode = (s) => s && s.replace(/\\u0026/g, "&").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\\"/g, '"');

async function kick() {
  const r = await get(`https://kick.com/api/v2/channels/${KICK}`, { headers: { accept: "application/json" } });
  if (!r.ok) throw new Error("kick http " + r.status);
  const j = await r.json();
  const ls = j.livestream;
  const live = !!(ls && ls.is_live !== false);
  return {
    live,
    url: `https://kick.com/${KICK}`,
    title: live ? clean(ls.session_title) : null,
    game: live ? (ls.categories?.[0]?.name || null) : null,
    viewers: live ? ls.viewer_count ?? null : null,
    thumb: live ? (ls.thumbnail?.url || ls.thumbnail?.src || null) : null,
    startedAt: live ? ls.created_at || ls.start_time || null : null,
    embed: `https://player.kick.com/${KICK}`,
  };
}

async function youtube() {
  const cookie = { cookie: "CONSENT=YES+cb; SOCS=CAI" };
  const r = await get(`https://www.youtube.com/@${YT_HANDLE}/live`, { headers: cookie });
  const h = await r.text();
  const channelId = YT_CHANNEL;
  // YouTube schimbă des structura paginii → mai multe variante de detecție
  const vpi = h.match(/"videoPrimaryInfoRenderer":\{"title":\{"runs":\[\{"text":"((?:[^"\\]|\\.)*)"[\s\S]{0,600}?"videoViewCountRenderer":\{([\s\S]{0,400}?)\}\}/);
  const live = /"isLiveNow":\s*true/.test(h) || !!(vpi && /"isLive":true/.test(vpi[2])) || /"liveIndicatorText":\{"simpleText"/.test(h);
  let vid = (h.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})"/) || [])[1]
    || (h.match(/"currentVideoEndpoint":\{[\s\S]{0,400}?"videoId":"([\w-]{11})"/) || [])[1]
    || (h.match(/"videoDetails":\{"videoId":"([\w-]{11})"/) || [])[1];
  if (!vid && vpi) { // entityKey = protobuf base64 care conține id-ul video
    const ek = (vpi[2].match(/"entityKey":"([^"]+)"/) || [])[1];
    if (ek) { try { const b = Buffer.from(ek, "base64"); if (b[0] === 0x12 && b[1] === 11) vid = b.slice(2, 13).toString(); } catch {} }
  }
  const out = { live: live && !!vid, url: `https://www.youtube.com/@${YT_HANDLE}`, channelId, title: null, game: null, viewers: null, thumb: null, videoId: null };
  if (out.live) {
    out.videoId = vid;
    out.url = `https://www.youtube.com/watch?v=${vid}`;
    out.embed = `https://www.youtube.com/embed/${vid}?autoplay=1&mute=1`;
    let t0 = null; try { t0 = vpi && JSON.parse('"' + vpi[1] + '"'); } catch { t0 = vpi && vpi[1]; }
    out.title = clean(decode(t0 || (h.match(/<meta name="title" content="([^"]+)"/) || [])[1]));
    out.viewers = num(((vpi && vpi[2]) || h).match(/"originalViewCount":"(\d+)"/)?.[1]);
    out.game = decode((h.match(/"richMetadataRenderer":\{"style":"RICH_METADATA_RENDERER_STYLE_BOX_ART".*?"title":\{"simpleText":"([^"]+)"/) || [])[1]) || null;
    out.thumb = `https://i.ytimg.com/vi/${vid}/maxresdefault_live.jpg`;
    out.startedAt = (h.match(/"startTimestamp":"([^"]+)"/) || [])[1] || null;
  }
  // ultimul video (RSS public, fără cheie)
  if (channelId) {
    try {
      const x = await (await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`)).text();
      const e = x.split("<entry>")[1];
      if (e) {
        const id = (e.match(/<yt:videoId>([^<]+)/) || [])[1];
        out.latest = { id, title: decode((e.match(/<title>([^<]+)/) || [])[1]), url: `https://www.youtube.com/watch?v=${id}`, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, published: (e.match(/<published>([^<]+)/) || [])[1] };
      }
    } catch {}
  }
  return out;
}

async function tiktok() {
  const base = { url: `https://www.tiktok.com/@${TIKTOK}/live`, title: null, game: null, viewers: null, thumb: null };
  // 1) endpoint-ul folosit de pagina de live
  try {
    const r = await get(`https://www.tiktok.com/api-live/user/room/?aid=1988&app_name=tiktok_web&device_platform=web_pc&uniqueId=${TIKTOK}&sourceType=54`, { headers: { referer: `https://www.tiktok.com/@${TIKTOK}/live` } });
    const j = await r.json();
    const room = j?.data?.liveRoom;
    if (room) {
      const live = room.status === 2;
      return { ...base, live, title: live ? room.title || null : null, viewers: live ? j.data.liveRoomStats?.userCount ?? null : null, thumb: live ? room.coverUrl || null : null, startedAt: live && room.startTime ? new Date(room.startTime * 1000).toISOString() : null, source: "api" };
    }
  } catch {}
  // 2) fallback: pagina de live
  const h = await (await get(base.url)).text();
  const m = h.match(/"liveRoom":\{.*?"status":(\d)/) || h.match(/"status":(\d),"[^"]*?","?roomId/);
  if (!m) throw new Error("tiktok: status negăsit");
  return { ...base, live: m[1] === "2", viewers: num((h.match(/"userCount":(\d+)/) || [])[1]), source: "html" };
}


// live-uri trecute: Kick VOD-uri + YouTube /streams
const KICK_ID = 8921658;
async function kickPast() {
  // API-ul nou de pe web.kick.com dă id-ul corect pentru link (kick.com/romanu/videos/<id>)
  const r = await get(`https://web.kick.com/api/v1/channels/${KICK_ID}/videos`, { headers: { accept: "application/json" } });
  if (!r.ok) return [];
  const j = await r.json();
  return (j.data || []).filter((v) => v.status === "public" && !v.is_live).slice(0, 8).map((v) => ({
    platform: "kick",
    title: clean(v.title) || "Live pe Kick",
    game: v.category?.name || null,
    date: v.start_time || null,
    views: v.viewer_count ?? null,
    thumb: v.thumbnail?.src ? `/api/thumb?k=${v.id}` : null,
    url: `https://kick.com/${KICK}/videos/${v.id}`,
  }));
}
async function ytPast() {
  const h = await (await get(`https://www.youtube.com/channel/${YT_CHANNEL}/streams`, { headers: { cookie: "CONSENT=YES+cb; SOCS=CAI", "accept-language": "en" } })).text();
  const out = [], seen = new Set();
  for (const part of h.split('"lockupViewModel":{').slice(1)) {
    const id = (part.match(/i\.ytimg\.com\/vi\/([\w-]{11})\//) || part.match(/"contentId":"([\w-]{11})"/) || [])[1];
    const t = (part.match(/"lockupMetadataViewModel":\{"title":\{"content":"((?:[^"\\]|\\.)*)"/) || [])[1];
    if (!id || !t || seen.has(id)) continue;
    seen.add(id);
    const ago = (part.match(/"content":"(Streamed [^"]*)"/) || [])[1] || null;
    const views = (part.match(/"content":"([\d.,KM]+) views"/) || [])[1] || null;
    out.push({ platform: "youtube", title: clean(decode(JSON.parse('"' + t + '"'))), ago, viewsText: views, thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, url: `https://www.youtube.com/watch?v=${id}` });
    if (out.length >= 8) break;
  }
  return out;
}

async function ttFollowers() {
  const h = await (await get(`https://www.tiktok.com/@${TIKTOK}`)).text();
  const m = h.match(/"followerCount":(\d+)/);
  return m ? Number(m[1]) : null;
}

async function safe(name, fn) {
  try { return { ok: true, ...(await fn()) }; }
  catch (e) { return { ok: false, live: false, error: String(e.message || e) }; }
}

export default async function handler(req, res) {
  const [k, y, t, kp, yp, ttf] = await Promise.all([safe("kick", kick), safe("youtube", youtube), safe("tiktok", tiktok), kickPast().catch(() => []), ytPast().catch(() => []), ttFollowers().catch(() => null)]);
  const platforms = { youtube: y, kick: k, tiktok: t };
  const liveOn = Object.entries(platforms).filter(([, p]) => p.live).map(([n]) => n);
  const total = Object.values(platforms).reduce((s, p) => s + (p.live && p.viewers ? p.viewers : 0), 0);
  // ordinea de afișare: YouTube (CS2) dacă e live, apoi Kick, apoi TikTok
  const primary = liveOn.includes("youtube") ? "youtube" : liveOn.includes("kick") ? "kick" : liveOn[0] || null;
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=120");
  res.setHeader("Access-Control-Allow-Origin", "*");
  // ultimele live-uri: alternăm Kick și YouTube ca să apară ambele
  const U = { second: 1, minute: 60, hour: 3600, day: 86400, week: 604800, month: 2592000, year: 31536000 };
  const SH = { s: "second", m: "minute", min: "minute", h: "hour", d: "day", w: "week", mo: "month", y: "year" };
  for (const v of yp) { const m = (v.ago || "").match(/(\d+)\s*(seconds?|minutes?|hours?|days?|weeks?|months?|years?|mo|min|s|m|h|d|w|y)\b/); const k = m && m[2].replace(/s$/, ""); const u = m && (U[k] ? k : SH[m[2]]); v.date = m ? new Date(Date.now() - m[1] * U[u] * 1000).toISOString() : null; }
  // amestecăm Kick + YouTube după dată, dar păstrăm minim 2 din fiecare dacă există
  const all = [...yp, ...kp].filter((v) => v.date).sort((a, b) => new Date(b.date) - new Date(a.date));
  let past = all.slice(0, 8);
  for (const src of [yp, kp]) { const have = past.filter((v) => v.platform === src[0]?.platform).length; if (src.length && have < 2) past = [...past.slice(0, 8 - (2 - have)), ...src.filter((v) => !past.includes(v)).slice(0, 2 - have)].sort((a, b) => new Date(b.date) - new Date(a.date)); }
  res.status(200).json({ checkedAt: new Date().toISOString(), live: liveOn.length > 0, liveOn, primary, totalViewers: total || null, platforms, past: past.slice(0, 8), tiktokFollowers: ttf });
}
