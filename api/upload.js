// Upload imagine premiu din /admin (imaginea e deja micșorată în browser).
import { put } from "@vercel/blob";
import { authed } from "./_auth.js";

export const config = { api: { bodyParser: false } };

export default async function handler(req, res) {
  res.setHeader("cache-control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  if (!(await authed(req))) return res.status(401).json({ error: "Parolă greșită" });
  const type = String(req.headers["content-type"] || "");
  if (!/^image\/(webp|png|jpeg)$/.test(type)) return res.status(400).json({ error: "format nesuportat" });
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > 2_000_000) return res.status(413).json({ error: "imagine prea mare" }); chunks.push(c); }
  const ext = type.split("/")[1].replace("jpeg", "jpg");
  const b = await put(`site/img/${Date.now().toString(36)}.${ext}`, Buffer.concat(chunks), { access: "public", addRandomSuffix: true, contentType: type, cacheControlMaxAge: 31536000 });
  res.json({ url: b.url });
}
