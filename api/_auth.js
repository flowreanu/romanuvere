import { createHash, timingSafeEqual } from "node:crypto";
const h = (s) => createHash("sha256").update(String(s || "")).digest();
export async function authed(req) {
  const pass = process.env.ADMIN_PASSWORD;
  const got = req.headers["x-admin-pass"];
  const ok = !!pass && !!got && timingSafeEqual(h(pass), h(got));
  if (!ok) await new Promise((r) => setTimeout(r, 700)); // încetinește ghicitul
  return ok;
}
