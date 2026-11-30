// Thumbnail per reluare Kick: Kick dă un link semnat care expiră în 5 minute,
// așa că îl descărcăm aici și îl servim din cache-ul Vercel (o zi).
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export default async function handler(req, res) {
  const id = String(req.query.v || "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return res.status(400).end();
  try {
    const j = await (await fetch(`https://kick.com/api/v1/video/${id}`, { headers: { "user-agent": UA, accept: "application/json" } })).json();
    const url = j?.livestream?.thumbnail;
    if (!url) throw 0;
    const img = await fetch(url);
    if (!img.ok) throw 0;
    res.setHeader("Content-Type", img.headers.get("content-type") || "image/jpeg");
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).send(Buffer.from(await img.arrayBuffer()));
  } catch {
    res.setHeader("Cache-Control", "public, s-maxage=600");
    // fallback: thumbnail-ul canalului (= ultimul live)
    res.redirect(302, "https://web.kick.com/api/v1/channels/8921658/thumbnail.jpeg?height=720");
  }
}
