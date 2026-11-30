const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
export default async function handler(req, res) {
  const j = await (await fetch("https://web.kick.com/api/v1/channels/8921658/videos", { headers: { "user-agent": UA, accept: "application/json" } })).json();
  res.json({ keys: Object.keys(j), n: j.data?.length, first: j.data?.[0], second: j.data?.[1] });
}
