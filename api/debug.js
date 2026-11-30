const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export default async function handler(req, res) {
  const k = await (await fetch("https://kick.com/api/v2/channels/romanu/videos", { headers: { "user-agent": UA, accept: "application/json" } })).json();
  const v = (Array.isArray(k) ? k : k.data)[0];
  const h = await (await fetch("https://www.youtube.com/channel/UCH0rcvcBFcmENkTnAXAroBw/streams", { headers: { "user-agent": UA, cookie: "CONSENT=YES+cb; SOCS=CAI", "accept-language": "en" } })).text();
  const i = h.indexOf("watch?v=");
  const j = h.indexOf('"lockupViewModel"'), r = h.indexOf('"videoRenderer"');
  res.json({ kickVod: v, ytLen: h.length, lockupAt: j, rendererAt: r, ytSnippetLockup: j > 0 ? h.slice(j, j + 2500) : null, ytSnippetRenderer: r > 0 ? h.slice(r, r + 1500) : null, ytWatch: i > 0 ? h.slice(i - 200, i + 300) : null });
}
