import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "jnd_dashboard_session";
const secret = () => process.env.DASHBOARD_PASSWORD || "";
function tokenFor(exp) {
  const payload = Buffer.from(JSON.stringify({ exp })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
function validToken(token) {
  if (!secret() || !token) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try { return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now(); }
  catch { return false; }
}
export function isAuthorized(req) {
  const cookie = req.headers.cookie || "";
  const token = cookie.split(";").map(x => x.trim()).find(x => x.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  return validToken(token);
}
export default async function handler(req, res) {
  if (!secret()) return res.status(503).json({ error: "Configure DASHBOARD_PASSWORD nas variáveis da Vercel." });
  if (req.method === "GET") return res.status(isAuthorized(req) ? 200 : 401).json({ authenticated: isAuthorized(req) });
  if (req.method === "POST") {
    const supplied = String(req.body?.password || "");
    const a = Buffer.from(supplied), b = Buffer.from(secret());
    const ok = a.length === b.length && timingSafeEqual(a, b);
    if (!ok) return res.status(401).json({ error: "Senha incorreta." });
    const exp = Date.now() + 12 * 60 * 60 * 1000;
    res.setHeader("Set-Cookie", `${COOKIE}=${tokenFor(exp)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=43200`);
    return res.status(200).json({ authenticated: true });
  }
  if (req.method === "DELETE") {
    res.setHeader("Set-Cookie", `${COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`);
    return res.status(200).json({ authenticated: false });
  }
  res.setHeader("Allow", "GET, POST, DELETE");
  return res.status(405).end("Method not allowed");
}