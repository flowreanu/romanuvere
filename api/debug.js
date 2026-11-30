const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export default async function handler(req, res) {
  let kv = null;
  try { kv = await (await fetch("https://kick.com/api/v1/video/a0959910-4890-4eca-abeb-c17db28e46cc", { headers: { "user-agent": UA, accept: "application/json" } })).json(); } catch (e) { kv = String(e); }
  const h = await (await fetch("https://www.youtube.com/channel/UCH0rcvcBFcmENkTnAXAroBw/streams", { headers: { "user-agent": UA, cookie: "CONSENT=YES+cb; SOCS=CAI", "accept-language": "en" } })).text();
  const j = h.indexOf('"lockupViewModel":{');
  const s = j > 0 ? h.slice(j, j + 6000) : null;
  res.json({ kickV1: kv && typeof kv === "object" ? { keys: Object.keys(kv), thumbnail: kv.thumbnail, livestream: kv.livestream && { thumbnail: kv.livestream.thumbnail, keys: Object.keys(kv.livestream) } } : kv, lock: s && s.replace(/"(clickTrackingParams|trackingParams|visibility|loggingDirectives)":("[^"]*"|\{[^{}]*\})/g, "").slice(0, 3500) });
}
