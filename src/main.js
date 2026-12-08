

const initial = {report_date:"",period:"",planned_receipt_jnd:0,receipt_jnd:0,planned_receipt_jnr:0,receipt_jnr:0,planned_processing_jnd:0,processing_jnd:0,processing_jnr:0,processing_global:0,expedition:0,productivity_mp:0,productivity_rl:0,checkout_status:"",checkin:[],pallets:[],tela20_pallets:"",tela20_retriage:"",notes:""};

let current = structuredClone(initial);
let reports = [];
let activeTab = "dashboard";
let authenticated = false;
const fmt = n => Number(n || 0).toLocaleString("pt-BR");
const pct = (a,b) => b ? ((a-b)/b*100) : 0;
const sign = n => n > 0 ? "+" : "";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const app = document.querySelector("#app");

function metric(label, value, sub, cls="") {
  return `<article class="metric"><div class="metric-label">${label}</div><div class="metric-value">${value}</div><div class="metric-sub ${cls}">${sub || "&nbsp;"}</div></article>`;
}
function status(v) { return v >= 0 ? "positive" : "negative"; }
function renderDashboard() {
  const r = current, checkinTotal = r.checkin.reduce((s,x)=>s+Number(x[1]||0),0);
  const palletsTotal = r.pallets.reduce((s,x)=>s+Number(x[1]||0),0);
  const recGlobal = Number(r.receipt_jnd)+Number(r.receipt_jnr);
  const recPlan = Number(r.planned_receipt_jnd)+Number(r.planned_receipt_jnr);
  const procDiff = Number(r.processing_jnd)-Number(r.planned_processing_jnd);
  const ranked = [...r.checkin].sort((a,b)=>b[1]-a[1]);
  return `
  <section class="hero">
    <div><div class="eyebrow">CENTRO DE CONTROLE • OPERAÇÕES</div><h1>Dashboard Operacional</h1><p>Visão diária de recebimento, processamento, check-in e expedição.</p></div>
    <div class="hero-actions"><span class="date-pill">${esc(r.period)}</span><button class="btn btn-primary" data-action="edit">✎ Atualizar relatório</button></div>
  </section>
  <div class="section-head"><div><h2>Indicadores gerais</h2><p>Consolidado do período informado</p></div><span class="live-tag"><i></i> Dados do relatório</span></div>
  <div class="metrics-grid">
    ${metric("Recebimento global",fmt(recGlobal),`${sign(pct(recGlobal,recPlan).toFixed(2))}${pct(recGlobal,recPlan).toFixed(2).replace(".",",")}% vs. planejado`,status(recGlobal-recPlan))}
    ${metric("Processamento global",fmt(r.processing_global),"JND + JNR informado")}
    ${metric("Expedição JND + JNR",fmt(r.expedition),"Volumes expedidos")}
    ${metric("Check-in total",fmt(checkinTotal),`${r.checkin.length} clientes informados`)}
  </div>
  <div class="content-grid">
    <article class="panel">
      <div class="panel-head"><div><h3>Recebimento</h3><p>Planejado x realizado</p></div><span class="tag tag-green">Global ${fmt(recGlobal)}</span></div>
      ${barRow("JND",r.receipt_jnd,r.planned_receipt_jnd)}
      ${barRow("JNR",r.receipt_jnr,r.planned_receipt_jnr)}
      <div class="total-line"><span>Planejado global</span><b>${fmt(recPlan)}</b></div>
      <div class="total-line"><span>Diferença global</span><b class="${status(recGlobal-recPlan)}">${sign(recGlobal-recPlan)}${fmt(recGlobal-recPlan)} volumes</b></div>
    </article>
    <article class="panel">
      <div class="panel-head"><div><h3>Processamento</h3><p>Meta e resultado por unidade</p></div><span class="tag tag-amber">Acompanhar</span></div>
      ${barRow("JND",r.processing_jnd,r.planned_processing_jnd)}
      <div class="split-stats"><div><small>Processamento JNR</small><b>${fmt(r.processing_jnr)}</b></div><div><small>Processamento global</small><b>${fmt(r.processing_global)}</b></div></div>
      <div class="total-line"><span>JND x planejado</span><b class="${status(procDiff)}">${fmt(procDiff)} volumes (${pct(r.processing_jnd,r.planned_processing_jnd).toFixed(2).replace(".",",")}%)</b></div>
      <p class="hint">${Number(r.processing_jnd)+Number(r.processing_jnr)!==Number(r.processing_global)?`Atenção: soma das unidades ${fmt(Number(r.processing_jnd)+Number(r.processing_jnr))}; global informado ${fmt(r.processing_global)}.`:"Global conferido com a soma das unidades."}</p>
    </article>
  </div>
  <div class="content-grid lower-grid">
    <article class="panel">
      <div class="panel-head"><div><h3>Produtividade JND</h3><p>Indicadores operacionais</p></div></div>
      <div class="productivity"><div class="prod-card"><span>MP</span><b>${Number(r.productivity_mp).toLocaleString("pt-BR",{maximumFractionDigits:1})}</b></div><div class="prod-card"><span>RL</span><b>${Number(r.productivity_rl).toLocaleString("pt-BR",{maximumFractionDigits:1})}</b></div></div>
    </article>
    <article class="panel">
      <div class="panel-head"><div><h3>Check-out</h3><p>Status do setor</p></div><span class="tag ${/finaliz/i.test(r.checkout_status)?"tag-green":"tag-amber"}">${/finaliz/i.test(r.checkout_status)?"Concluído":"Em acompanhamento"}</span></div>
      <div class="checkout-status"><span class="check-icon">✓</span><div><b>${esc(r.checkout_status)}</b><small>Status registrado no relatório</small></div></div>
    </article>
  </div>
  <article class="panel">
    <div class="panel-head"><div><h3>Check-in por cliente</h3><p>Volume recebido por cliente • total ${fmt(checkinTotal)}</p></div><span class="tag tag-blue">${r.checkin.length} operações</span></div>
    <div class="chart-list">${ranked.map(([name,val])=>`<div class="chart-row"><div class="chart-name">${esc(name)}</div><div class="chart-track"><div class="chart-fill" style="width:${checkinTotal?Math.max(1,val/Math.max(...ranked.map(x=>x[1]))*100):0}%"></div></div><b>${fmt(val)}</b></div>`).join("")}</div>
  </article>
  <div class="content-grid">
    <article class="panel">
      <div class="panel-head"><div><h3>Expedição • Pallets em piso</h3><p>Distribuição por praça</p></div><span class="tag tag-amber">${palletsTotal} pallets</span></div>
      <div class="pallet-grid">${r.pallets.map(([p,n])=>`<div class="pallet-card"><b>${fmt(n)}</b><span>${esc(p)}</span></div>`).join("")}</div>
    </article>
    <article class="panel">
      <div class="panel-head"><div><h3>Prazos • Tela 20</h3><p>Acompanhamento de pendências</p></div></div>
      <div class="deadline-item"><span>Pallets em piso</span><b>${esc(r.tela20_pallets || "Não informado")}</b></div>
      <div class="deadline-item"><span>Pedidos na retriagem</span><b>${esc(r.tela20_retriage || "Não informado")}</b></div>
      <div class="note-box">${r.notes ? esc(r.notes) : "Nenhuma observação operacional registrada."}</div>
    </article>
  </div>
  <footer class="report-footer"><span>Dashboard Operacional • JND</span><span>Atualizado pelo formulário de gestão</span></footer>`;
}
function barRow(label,real,plan) {
  const p = Number(plan)?Number(real)/Number(plan)*100:0;
  const d = Number(real)-Number(plan);
  return `<div class="bar-block"><div class="bar-label"><b>${label}</b><span>${fmt(real)} <small>/ ${fmt(plan)}</small></span></div><div class="bar-track"><div class="bar-fill ${d>=0?"fill-green":"fill-blue"}" style="width:${Math.min(p,100)}%"></div></div><div class="bar-foot"><span>${p.toFixed(2).replace(".",",")}% atingido</span><b class="${status(d)}">${sign(d)}${fmt(d)}</b></div></div>`;
}
function input(label,key,value,type="number") {
  return `<label class="field"><span>${label}</span><input name="${key}" type="${type}" value="${esc(value)}" ${type==="number"?'step="any" min="0"':""}></label>`;
}
function renderForm() {
  const r=current;
  return `<section class="hero compact"><div><div class="eyebrow">EDIÇÃO DE DADOS</div><h1>Atualizar relatório</h1><p>Preencha os indicadores e salve uma nova versão diária.</p></div><button class="btn btn-outline" data-action="dashboard">← Voltar ao dashboard</button></section>
  <form id="report-form">
    <div class="form-section"><h3>Identificação</h3><div class="form-grid">${input("Data do relatório","report_date",r.report_date,"date")}${input("Período / título","period",r.period,"text")}</div></div>
    <div class="form-section"><h3>Recebimento</h3><div class="form-grid">${input("Planejado JND","planned_receipt_jnd",r.planned_receipt_jnd)}${input("Realizado JND","receipt_jnd",r.receipt_jnd)}${input("Planejado JNR","planned_receipt_jnr",r.planned_receipt_jnr)}${input("Realizado JNR","receipt_jnr",r.receipt_jnr)}</div></div>
    <div class="form-section"><h3>Processamento e expedição</h3><div class="form-grid">${input("Planejado processamento JND","planned_processing_jnd",r.planned_processing_jnd)}${input("Processamento JND","processing_jnd",r.processing_jnd)}${input("Processamento JNR","processing_jnr",r.processing_jnr)}${input("Processamento global informado","processing_global",r.processing_global)}${input("Expedição JND + JNR","expedition",r.expedition)}${input("Produtividade MP","productivity_mp",r.productivity_mp)}${input("Produtividade RL","productivity_rl",r.productivity_rl)}</div></div>
    <div class="form-section"><div class="section-title-row"><h3>Check-in por cliente</h3><button type="button" class="btn btn-small btn-outline" data-action="add-checkin">+ Adicionar cliente</button></div><div id="checkin-fields">${r.checkin.map((x,i)=>checkinField(x,i)).join("")}</div><div class="calculated-total">Total automático de check-in <b id="checkin-total">${fmt(r.checkin.reduce((s,x)=>s+Number(x[1]||0),0))}</b></div></div>
    <div class="form-section"><div class="section-title-row"><h3>Expedição • Pallets em piso</h3><button type="button" class="btn btn-small btn-outline" data-action="add-pallet">+ Adicionar praça</button></div><div id="pallet-fields">${r.pallets.map((x,i)=>palletField(x,i)).join("")}</div></div>
    <div class="form-section"><h3>Check-out e prazos</h3><div class="form-grid">${input("Status do check-out","checkout_status",r.checkout_status,"text")}${input("Tela 20 • Pallets em piso","tela20_pallets",r.tela20_pallets,"text")}${input("Tela 20 • Pedidos na retriagem","tela20_retriage",r.tela20_retriage,"text")}</div><label class="field"><span>Observações operacionais</span><textarea name="notes" rows="3" placeholder="Registre ocorrências, riscos, atrasos e ações...">${esc(r.notes)}</textarea></label></div>
    <div class="form-actions"><button type="button" class="btn btn-outline" data-action="dashboard">Cancelar</button><button type="submit" class="btn btn-primary">Salvar relatório</button></div>
  </form>`;
}
function checkinField(x,i) { return `<div class="dynamic-row"><input aria-label="Cliente" data-list="checkin" data-index="${i}" data-part="0" value="${esc(x[0])}" placeholder="Nome do cliente"><input aria-label="Volumes" data-list="checkin" data-index="${i}" data-part="1" type="number" min="0" value="${esc(x[1])}" placeholder="Volumes"><button type="button" class="icon-btn" data-remove="checkin" data-index="${i}" title="Remover">×</button></div>`; }
function palletField(x,i) { return `<div class="dynamic-row"><input aria-label="Praça" data-list="pallets" data-index="${i}" data-part="0" value="${esc(x[0])}" placeholder="Praça"><input aria-label="Quantidade" data-list="pallets" data-index="${i}" data-part="1" type="number" min="0" value="${esc(x[1])}" placeholder="Quantidade"><button type="button" class="icon-btn" data-remove="pallets" data-index="${i}" title="Remover">×</button></div>`; }
function renderHistory() {
  return `<section class="hero compact"><div><div class="eyebrow">ACOMPANHAMENTO</div><h1>Histórico de relatórios</h1><p>Consulte os relatórios salvos no banco de dados.</p></div><button class="btn btn-outline" data-action="dashboard">← Dashboard</button></section>
  <article class="panel">${reports.length?`<div class="history-list">${reports.map(x=>`<div class="history-item"><div><b>${esc(x.title || "Relatório operacional")}</b><small>${new Date(x.report_date+"T12:00:00").toLocaleDateString("pt-BR")} • salvo em ${new Date(x.created_at).toLocaleString("pt-BR")}</small></div><div class="history-actions"><button class="btn btn-small btn-outline" data-load="${x.id}">Abrir</button>${x.id==="example"?"":`<button class="btn btn-small btn-danger" data-delete="${x.id}">Excluir</button>`}</div></div>`).join("")}</div>`:`<div class="empty-state"><b>Nenhum relatório salvo ainda</b><span>Preencha o formulário e salve o primeiro relatório.</span></div>`}</article>`;
}
function renderLogin(error="") {
  app.innerHTML = `<main class="login-page"><form id="login-form" class="login-card"><div class="brand-mark login-mark">J</div><div class="eyebrow">ACESSO RESTRITO</div><h1>Dashboard Operacional</h1><p>Entre com a senha de acesso fornecida pelo administrador.</p><label class="field"><span>Senha de acesso</span><input name="password" type="password" autocomplete="current-password" required autofocus placeholder="Digite sua senha"></label>${error?`<div class="login-error">${esc(error)}</div>`:""}<button class="btn btn-primary login-submit" type="submit">Entrar no dashboard</button><small>JND • Gestão operacional</small></form></main>`;
}
function render() {
  if (!authenticated) { renderLogin(); return; }
  app.innerHTML = `<div class="app-shell"><aside class="sidebar"><div class="brand"><div class="brand-mark">J</div><div><b>JND</b><small>OPERAÇÕES</small></div></div><div class="nav-label">MENU PRINCIPAL</div><button class="nav-item ${activeTab==="dashboard"?"active":""}" data-action="dashboard"><span>▦</span> Visão geral</button><button class="nav-item ${activeTab==="form"?"active":""}" data-action="edit"><span>✎</span> Atualizar relatório</button><button class="nav-item ${activeTab==="history"?"active":""}" data-action="history"><span>◷</span> Histórico</button><div class="sidebar-bottom"><div class="secure"><span>●</span> Acesso protegido</div><small>Dashboard Operacional<br>JND • Gestão diária</small><button class="logout-btn" data-action="logout">Sair da conta</button></div></aside><main class="main">${activeTab==="form"?renderForm():activeTab==="history"?renderHistory():renderDashboard()}</main></div><div id="toast" class="toast"></div>`;
}
function toast(msg, bad=false) { const el=document.querySelector("#toast"); if(!el)return; el.textContent=msg; el.className="toast show"+(bad?" error":""); setTimeout(()=>el.className="toast",3500); }
async function api(path="",opts={}) {
  const r=await fetch("/api/reports"+path,{...opts,headers:{"Content-Type":"application/json",...(opts.headers||{})}});
  if(r.status===401) throw new Error("Acesso não autorizado. Verifique a senha configurada na Vercel.");
  const data=r.status===204?null:await r.json();
  if(!r.ok) throw new Error(data?.error||"Não foi possível concluir a operação.");
  return data;
}
async function loadReports() { try { reports=await api(); if(reports.length && !current.report_date) current={...reports[0].data,report_date:reports[0].report_date}; } catch(e) { if(!String(e.message).includes("Configure SUPABASE")) toast(e.message,true); } }
function collectForm(form) {
  const d=new FormData(form), n=k=>Number(d.get(k)||0);
  const list=(name)=>[...document.querySelectorAll(`[data-list="${name}"]`)].reduce((a,el)=>{const i=Number(el.dataset.index),p=Number(el.dataset.part);a[i]??=[];a[i][p]=p===0?el.value:Number(el.value||0);return a;},[]).filter(x=>x.length&&String(x[0]).trim());
  return {report_date:d.get("report_date"),period:d.get("period"),planned_receipt_jnd:n("planned_receipt_jnd"),receipt_jnd:n("receipt_jnd"),planned_receipt_jnr:n("planned_receipt_jnr"),receipt_jnr:n("receipt_jnr"),planned_processing_jnd:n("planned_processing_jnd"),processing_jnd:n("processing_jnd"),processing_jnr:n("processing_jnr"),processing_global:n("processing_global"),expedition:n("expedition"),productivity_mp:n("productivity_mp"),productivity_rl:n("productivity_rl"),checkout_status:d.get("checkout_status"),checkin:list("checkin"),pallets:list("pallets"),tela20_pallets:d.get("tela20_pallets"),tela20_retriage:d.get("tela20_retriage"),notes:d.get("notes")};
}
app.addEventListener("click",async e=>{
  const action=e.target.closest("[data-action]")?.dataset.action;
  if(action==="logout"){try{await fetch("/api/auth",{method:"DELETE"});}catch{} authenticated=false;current=structuredClone(initial);reports=[];renderLogin();return;}
  if(action==="dashboard"){activeTab="dashboard";render();}
  if(action==="edit"){activeTab="form";render();}
  if(action==="history"){activeTab="history";await loadReports();render();}
  if(action==="add-checkin"){current=collectForm(document.querySelector("#report-form"));current.checkin.push(["",0]);render();}
  if(action==="add-pallet"){current=collectForm(document.querySelector("#report-form"));current.pallets.push(["",0]);render();}
  const rem=e.target.closest("[data-remove]");
  if(rem){current=collectForm(document.querySelector("#report-form"));current[rem.dataset.remove].splice(Number(rem.dataset.index),1);render();}
  const load=e.target.closest("[data-load]");
  if(load){const found=reports.find(x=>String(x.id)===load.dataset.load);if(found){current={...found.data,report_date:found.report_date};activeTab="dashboard";render();}}
  const del=e.target.closest("[data-delete]");
  if(del&&confirm("Excluir este relatório do histórico?")){try{await api("?id="+encodeURIComponent(del.dataset.delete),{method:"DELETE"});await loadReports();render();toast("Relatório excluído.");}catch(err){toast(err.message,true);}}
});
app.addEventListener("input",e=>{
  if(e.target.dataset.list){const {list,index,part}=e.target.dataset;current[list][Number(index)][Number(part)]=Number(part)===1?Number(e.target.value||0):e.target.value;if(list==="checkin"){const total=current.checkin.reduce((s,x)=>s+Number(x[1]||0),0);const el=document.querySelector("#checkin-total");if(el)el.textContent=fmt(total);}}
});
app.addEventListener("submit",async e=>{
  if(e.target.id==="login-form"){
    e.preventDefault();
    const password=new FormData(e.target).get("password");
    try{
      const response=await fetch("/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password})});
      const result=await response.json();
      if(!response.ok) return renderLogin(result.error || "Não foi possível entrar.");
      authenticated=true; await loadReports(); render();
    }catch{renderLogin("Falha de conexão. Tente novamente.");}
    return;
  }
  if(e.target.id!=="report-form")return;e.preventDefault();
  const data=collectForm(e.target);
  if(!data.report_date){toast("Informe a data do relatório.",true);return;}
  try{await api("",{method:"POST",body:JSON.stringify({report_date:data.report_date,title:data.period,data})});current=data;await loadReports();activeTab="dashboard";render();toast("Relatório salvo com sucesso.");}
  catch(err){toast(err.message,true);}
});
(async()=>{
  try{const r=await fetch("/api/auth");authenticated=r.ok;}catch{authenticated=false;}
  if(authenticated) await loadReports();
  render();
})();
