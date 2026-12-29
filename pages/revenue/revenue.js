let revenueQuery='',revenueCategory='';
function revenueReport(data,query='',category=''){
 const rows=sortProductItems(data.products).filter(p=>(!category||inCategory(p,category))&&(p.name+' '+p.sku).toLowerCase().includes(query.trim().toLowerCase())).map(p=>({id:p.id,sku:p.sku,name:p.name,qty:0,price:p.price,discountQty:0,discount:0,revenue:0,cost:data.printCosts?.[p.id]||0,prices:new Set()}));
 const byId=new Map(rows.map(r=>[r.id,r]));let estimated=false;
 for(const t of data.transactions){if(t.items.some(i=>i.revenue===undefined)&&(t.orderDiscount||(t.offers||[]).some(o=>o.scope==='order')))estimated=true;
  for(const i of allocateTransactionRevenue(t,data)){const row=byId.get(i.id);if(!row)continue;row.qty+=i.qty;row.prices.add(i.original);row.revenue+=i.revenue;row.discount+=i.original*i.qty-i.revenue;row.discountQty+=(i.orderShare||i.couponShare)?i.qty:(i.discountQty??(i.unit<i.original?i.qty:0))}
 }
 const totals=rows.reduce((s,r)=>({revenue:s.revenue+r.revenue,discount:s.discount+r.discount,cost:s.cost+r.cost}),{revenue:0,discount:0,cost:0});totals.profit=totals.revenue-totals.cost;
 return {rows,totals,estimated};
}
function profitText(n){return (n>0?'+ ':n<0?'− ':'')+money(Math.abs(n))}
function productEarnings(rows){
 const catalog=new Map(db.products.map(p=>[p.id,p]));
 const ranked=[...rows].sort((a,b)=>b.revenue-a.revenue||b.qty-a.qty);
 const gap=ranked.filter(r=>r.cost>r.revenue).length;
 return uiTemplate`<details class="earnings"><summary>商品營收排行 · 尚未回本 ${gap} 件</summary>
 <p>依已儲存的整批成本計算，未填或為零時不顯示回收率。</p>
 ${ranked.map((r,i)=>{
  const p=catalog.get(r.id),units=p.initial+Number(sellsDisplay(p));
  const pct=(n,d)=>d>0?(100*n/d).toFixed(1)+'%':'—';
  return uiTemplate`<article><strong>${i+1}. ${esc(r.name)}</strong><span>商品營收 ${money(r.revenue)}</span>
   <span>單品利潤 ${profitText(r.revenue-r.cost)}</span><span>${r.cost?ui('成本回收率')+' '+pct(r.revenue,r.cost):''}</span>
   <span>銷售率 ${pct(r.qty,units)}</span></article>`;
 }).join('')}
 <p class="sub">銷售率以期間售出件數（含贈品）除以起始庫存加可販售展示品。</p></details>`;
}
const revenueView={batch:false,selected:null,recovery:'all'};
function revenuePrice(r){
 return [...(r.prices.size?r.prices:[r.price])].sort((a,b)=>a-b).map(money).join(' / ');
}
function costInput(r){
 return uiTemplate`<input data-print-cost="${esc(r.id)}" type="text" inputmode="numeric" placeholder="0" pattern="[0-9]+" enterkeyhint="done" aria-describedby="costHint" aria-label="${esc(r.name)} · 整批印製成本" value="${esc(costDrafts.get(r.id)??r.cost)}">`;
}
function revenueName(r){
 return `<div class="who"><small>${esc(r.sku)}</small><b>${esc(r.name)}</b></div>`;
}
function itemProfit(r){
 const net=r.revenue-r.cost;
 return `<strong class="${net>0?'gain':net<0?'loss':''}">${profitText(net)}</strong>`;
}
function bulkCostHTML(rows){
 const labels=['商品名稱','整批印製成本','售出','販售單價','折扣數量','總折扣','商品營收','單品利潤'];
 return `<div class="cost-ledger" role="table" aria-label="${ui('批量編輯成本')}">
 <div class="ledger-head line" role="row">${labels.map(l=>`<span role="columnheader">${ui(l)}</span>`).join('')}</div>
 ${rows.map(r=>`<div class="line" role="row">
  <div role="rowheader">${revenueName(r)}</div>
  ${[costInput(r),r.qty,revenuePrice(r),r.discountQty,money(r.discount),`<b>${money(r.revenue)}</b>`,itemProfit(r)].map((value,i)=>`<div role="cell" data-key="${ui(labels[i+1])}">${value}</div>`).join('')}
 </div>`).join('')}</div>`;
}
function recoveryHTML(rows){
 const ratio=r=>r.cost?r.revenue/r.cost:-1;
 const status=r=>!r.cost||r.revenue>=r.cost?'covered':'pending';
 const covered=rows.filter(r=>status(r)==='covered').length;
 const choices=[['all','全部',rows.length],['pending','未回本',rows.length-covered],['covered','已回本',covered]];
 const heading=uiTemplate`<div class="cap"><h2>成本回收率</h2>
  <select id="recoveryFilter" aria-label="篩選回本狀態">
   ${choices.map(([key,label,n])=>`<option value="${key}" ${key===revenueView.recovery?'selected':''}>${ui(label)} (${n})</option>`).join('')}
  </select></div>`;
 const ranked=rows.filter(r=>revenueView.recovery==='all'||status(r)===revenueView.recovery)
  .sort((a,b)=>ratio(b)-ratio(a));
 const f=ranked.find(r=>r.id===revenueView.selected)||ranked[0];
 if(!f)return uiTemplate`<div class="results"><article class="ranking">${heading}<p role="status">沒有符合的商品</p></article></div>`;
 revenueView.selected=f.id;
 const product=db.products.find(p=>p.id===f.id);
 return uiTemplate`<div class="results">
 <article class="ranking">${heading}
 ${ranked.map(r=>{
  const rate=ratio(r);
  const progress=!r.cost?ui('單品利潤'):rate>=1?ui('已回本'):ui('距回本還差')+' '+money(r.cost-r.revenue);
  return `<button data-target-product="${esc(r.id)}" aria-controls="revenueDetail" aria-pressed="${r===f}">
   <span class="pair"><b>${esc(r.name)}</b>${r.cost?`<strong>${(rate*100).toFixed(1)}%</strong>`:itemProfit(r)}</span>
   ${r.cost?`<span class="track"><i class="${rate>=1?'covered':''}" style="width:${Math.max(0,Math.min(100,rate*100))}%"></i></span>`:''}
   <span class="pair"><small>${esc(r.sku)}</small><small>${progress}</small></span></button>`;
 }).join('')}</article>
 <article class="focus-cost" id="revenueDetail"><div class="identity"><img alt="" src="${esc(product.image||illustration(0))}">${revenueName(f)}</div>
 <div class="pair">商品營收<b>${money(f.revenue)}</b></div>
 <div class="pair">已儲存成本<b>${f.cost?'− '+money(f.cost):money(0)}</b></div>
 <div class="tile-profit">單品利潤${itemProfit(f)}</div>
 <div class="facts"><span>售出<b>${f.qty}</b></span><span>折扣數量<b>${f.discountQty}</b></span><span>總折扣<b>${money(f.discount)}</b></span></div>
 <div class="pair">販售單價<b>${revenuePrice(f)}</b></div>
 <label class="pair">整批印製成本${costInput(f)}</label>
 <p>成本留白視為 0。儲存後更新利潤與回收率。</p></article></div>`;
}
function revenueHTML(){
 if(revenueCategory&&!db.categories.includes(revenueCategory))revenueCategory='';
 const {rows,totals,estimated,matchingTotal,matchingCount}=currentReport();
 return uiTemplate`<section class="view revenue-view cost-board">${periodHTML()}<p class="scope">符合條件的整單金額 ${money(matchingTotal)} · 下方只計入符合篩選的商品</p><div class="stats revenue-stats ${fromDay||toDay?"period-stats":""}"><div class="stat"><span class="sub">商品營收</span><strong>${money(totals.revenue)}</strong></div><div class="stat"><span class="sub">總折扣</span><strong>${money(totals.discount)}</strong></div>${fromDay||toDay?uiTemplate`<div class="stat"><span class="sub">交易筆數</span><strong>${matchingCount}</strong></div>`:""}<div class="stat"><span class="sub">總成本</span><strong>${money(totals.cost)}</strong></div><div class="stat"><span class="sub">利潤</span><strong class="${totals.profit>0?'profit-positive':totals.profit<0?'profit-negative':''}">${profitText(totals.profit)}</strong></div></div>
 <div class="actions inventory-bulk"><input id="revenueSearch" type="search" aria-label="搜尋商品名稱、編號" placeholder="搜尋商品名稱、編號" value="${esc(revenueQuery)}"><label><span>商品分類</span><select id="revenueCategory" aria-label="商品分類"><option value="">所有分類</option>${db.categories.map(c=>`<option value="${esc(c)}" ${c===revenueCategory?'selected':''}>${esc(c)}</option>`).join('')}</select></label><button id="exportRevenue">匯出 CSV</button></div>
 ${estimated?ui('<p class="notice">部分舊交易未保存訂單折扣分攤範圍，依現有活動重建；活動已移除時按全單分攤。交易總額保持不變。</p>'):''}
 <div class="commit cost-save-actions">
 <button id="toggleCosts" aria-controls="costWorkspace" aria-expanded="${revenueView.batch}">${ui(revenueView.batch?'返回回本進度':'批量編輯成本')}</button>
 <small id="costHint">Enter / Ctrl+S · 儲存全部成本</small><span class="sub" id="draftCount" role="status"></span><button class="primary" type="button" id="saveCosts" disabled>儲存全部成本</button></div>
 <div class="revenue-list" id="costWorkspace">${!revenueView.batch?recoveryHTML(rows):rows.length?bulkCostHTML(rows):ui('<div class="empty">沒有符合的商品</div>')}</div>
 ${productEarnings(rows)}
 <details><summary>成本與折扣計算說明</summary>
 <p class="sub">整批成本不按日期分攤，請勿加總不同期間的利潤。篩選會同步更新上方金額；多分類商品只計算一次。印製成本為整批總成本，修改後按儲存。販售單價列出歷史交易原價，未售出則顯示目前定價。</p>
<p class="sub">營收已扣除商品優惠、訂單折抵與優惠碼。訂單折扣按適用商品金額比例分配，整元餘數優先分給低價商品。折扣數量為有折扣的售出件數，同一件不重複計算。</p></details></section>`;
}
function revenueCsv(report){
 const cell=v=>'"'+String(typeof v==='string'&&/^[=+\-@\t\r]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"';
 const rows=[...(report.scope?[report.scope]:[]),[ui('商品營收'),ui('總折扣'),ui('總成本'),ui('利潤')],[report.totals.revenue,report.totals.discount,report.totals.cost,report.totals.profit],[],[ui('商品編號'),ui('商品名稱'),ui('整批印製成本'),ui('售出數量'),ui('販售單價'),ui('折扣數量'),ui('總折扣'),ui('營收金額')],...report.rows.map(r=>[r.sku,r.name,r.cost,r.qty,[...(r.prices.size?r.prices:new Set([r.price]))].sort((a,b)=>a-b).join(' / '),r.discountQty,r.discount,r.revenue])];
 return '\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}
function costShortcut(event){
 if(page!=='revenue'||event.defaultPrevented||event.isComposing||event.keyCode===229||$('dialog[open]'))return;
 const field=event.target.closest?.('[data-print-cost]');
 const shortcut=(event.ctrlKey||event.metaKey)&&!event.shiftKey&&!event.altKey&&event.key.toLowerCase()==='s';
 if(!shortcut&&!(field&&event.key==='Enter'))return;
 event.preventDefault();
 if(!event.repeat&&costDrafts.size)$('#saveCosts').click();
}
function bindRevenue(){if(page!=='revenue')return;
 document.addEventListener('keydown',costShortcut);
 const toggle=$('#toggleCosts');
 if(toggle)toggle.onclick=()=>{
  revenueView.batch=!revenueView.batch;
  render();
  $('#toggleCosts').focus({preventScroll:true});
 };
 const ranking=$('.cost-board .ranking');
 if(ranking){
  if($('#recoveryFilter'))$('#recoveryFilter').onchange=e=>{
   revenueView.recovery=e.target.value;
   render();
   $('#recoveryFilter').focus({preventScroll:true});
  };
  const active=ranking.querySelector('[aria-pressed=true]');
  if(active&&ranking.scrollHeight>ranking.clientHeight){
   ranking.scrollTop=active.getBoundingClientRect().top-ranking.getBoundingClientRect().top-ranking.querySelector(".cap").offsetHeight-18;
  }
  ranking.onclick=e=>{
   const button=e.target.closest('[data-target-product]');
   if(!button)return;
   const top=ranking.scrollTop;
   revenueView.selected=button.dataset.targetProduct;
   render();
   const list=$('.cost-board .ranking');
   list.scrollTop=top;
   list.querySelector('[aria-pressed=true]').focus({preventScroll:true});
   if(innerWidth<=850)$('#revenueDetail').scrollIntoView({block:'nearest'});
  };
 }
 $('#revenueSearch').oninput=e=>{revenueQuery=e.target.value;render();$('#revenueSearch').focus()};$('#revenueCategory').onchange=e=>{revenueCategory=e.target.value;render()};
 const reportDrafts=()=>{$('#saveCosts').disabled=!costDrafts.size;$('#draftCount').textContent=costDrafts.size?ui('未儲存成本')+' · '+costDrafts.size:''};
 reportDrafts();
 document.querySelectorAll('[data-print-cost]').forEach(input=>{
  const id=input.dataset.printCost;
  let previous=input.value;
  input.oninput=()=>{
   // Reject the whole invalid edit rather than turning e.g. 12.50 into 1250.
   const value=input.value.replace(/[０-９]/g,c=>String(c.charCodeAt(0)-65296));
   if(/[^0-9]/.test(value)){
    input.value=previous;
    toast(ui('成本請填 0 或正整數'));
    return;
   }
   if(input.value!==value)input.value=value;
   previous=value;
   if(value===String(db.printCosts?.[id]||0))costDrafts.delete(id);
   else costDrafts.set(id,value);
   reportDrafts();
  };
 });
 $('#saveCosts').onclick=()=>{
  const active=document.activeElement?.dataset.printCost;
  const ledgerTop=$('.cost-ledger')?.scrollTop;
  if(!saveCosts())return;
  render();
  if(ledgerTop&&$('.cost-ledger'))$('.cost-ledger').scrollTop=ledgerTop;
  if(active){
   const field=Array.from(document.querySelectorAll('[data-print-cost]')).find(el=>el.dataset.printCost===active);
   field?.focus({preventScroll:true});
  }
 };
 $('#exportRevenue').onclick=()=>{if(costDrafts.size)return toast(ui('請先儲存修改'));const blob=new Blob([revenueCsv(currentReport())],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='revenue-'+localDay(new Date())+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
}

const costDrafts=new Map();
function saveCosts(){
 if(!costDrafts.size)return true;
 const next=structuredClone(db);next.printCosts??={};
 for(const [id,value] of costDrafts){
  if(!/^[0-9]*$/.test(value)||!Number.isSafeInteger(+value)){toast((db.products.find(p=>p.id===id)?.sku||'')+'　'+ui('成本請填 0 或正整數'));return false}
  next.printCosts[id]=Number(value||0);
 }
 if(!persist(next))return false;
 costDrafts.clear();toast(ui('成本已儲存'));return true;
}
function currentReport(){
 const transactions=periodOrders();
 const report=revenueReport({...db,transactions},revenueQuery,revenueCategory);
 const ids=new Set(report.rows.map(r=>r.id));
 const matching=transactions.filter(t=>t.items.some(i=>ids.has(i.id)));
 report.matchingCount=matching.length;
 report.matchingTotal=matching.reduce((sum,t)=>sum+t.total,0);
 report.scope=[ui('從'),fromDay,ui('至'),toDay,ui('商品分類'),revenueCategory||ui('所有分類'),ui('搜尋商品'),revenueQuery,ui('符合條件的整單金額'),report.matchingTotal];
 return report;
}
