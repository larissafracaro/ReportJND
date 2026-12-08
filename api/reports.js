import { initial } from "./_initial.js";
import { isAuthorized } from "./auth.js";
const headers = (key) => ({
  "apikey": key,
  "Authorization": `Bearer ${key}`,
  "Content-Type": "application/json",
  "Prefer": "return=representation"
});

export default async function handler(req, res) {
  if (!isAuthorized(req)) return res.status(401).json({ error: "Sessão expirada. Entre novamente." });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return res.status(503).json({ error: "Configure SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY na Vercel." });
  const endpoint = `${url.replace(/\/$/, "")}/rest/v1/reports?select=*`;
  try {
    if (req.method === "GET") {
      const r = await fetch(`${endpoint}&order=report_date.desc,created_at.desc`, { headers: headers(key) });
      const data = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: data.message || "Falha ao consultar relatórios." });
      return res.status(200).json(data.length ? data : [{id:"example",report_date:initial.report_date,title:initial.period,data:initial,created_at:"2026-12-08T12:00:00Z"}]);
    }
    if (req.method === "POST") {
      const payload = req.body;
      if (!payload || !payload.report_date || !payload.data) return res.status(400).json({ error: "Dados incompletos." });
      const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/reports`, {
        method: "POST", headers: { ...headers(key), "Prefer": "return=representation" },
        body: JSON.stringify({ report_date: payload.report_date, title: payload.title || "Relatório operacional", data: payload.data })
      });
      const data = await r.json();
      if (!r.ok) return res.status(r.status).json({ error: data.message || "Falha ao salvar." });
      return res.status(201).json(data[0]);
    }
    if (req.method === "DELETE") {
      const id = req.query.id;
      if (!id) return res.status(400).json({ error: "Informe o ID do relatório." });
      const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/reports?id=eq.${encodeURIComponent(id)}`, {
        method: "DELETE", headers: headers(key)
      });
      if (!r.ok) return res.status(r.status).json({ error: "Falha ao excluir." });
      return res.status(204).end();
    }
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).end("Method not allowed");
  } catch (e) {
    return res.status(500).json({ error: "Erro de comunicação com o banco de dados." });
  }
}