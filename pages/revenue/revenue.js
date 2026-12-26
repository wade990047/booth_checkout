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
   <span>利潤 ${profitText(r.revenue-r.cost)}</span><span>成本回收率 ${pct(r.revenue,r.cost)}</span>
   <span>銷售率 ${pct(r.qty,units)}</span></article>`;
 }).join('')}
 <p class="sub">銷售率以期間售出件數（含贈品）除以起始庫存加可販售展示品。</p></details>`;
}
function revenueHTML(){
 if(revenueCategory&&!db.categories.includes(revenueCategory))revenueCategory='';
 const {rows,totals,estimated,matchingTotal,matchingCount}=currentReport();
 return uiTemplate`<section class="view revenue-view">${periodHTML()}<p class="scope">符合條件的整單金額 ${money(matchingTotal)} · 下方只計入符合篩選的商品</p><div class="stats revenue-stats ${fromDay||toDay?"period-stats":""}"><div class="stat"><span class="sub">商品營收</span><strong>${money(totals.revenue)}</strong></div><div class="stat"><span class="sub">總折扣</span><strong>${money(totals.discount)}</strong></div>${fromDay||toDay?uiTemplate`<div class="stat"><span class="sub">交易筆數</span><strong>${matchingCount}</strong></div>`:""}<div class="stat"><span class="sub">總成本</span><strong>${money(totals.cost)}</strong></div><div class="stat"><span class="sub">利潤</span><strong class="${totals.profit>0?'profit-positive':totals.profit<0?'profit-negative':''}">${profitText(totals.profit)}</strong></div></div>
 <div class="actions inventory-bulk"><input id="revenueSearch" type="search" aria-label="搜尋商品名稱、編號" placeholder="搜尋商品名稱、編號" value="${esc(revenueQuery)}"><label>商品分類 <select id="revenueCategory"><option value="">所有分類</option>${db.categories.map(c=>`<option value="${esc(c)}" ${c===revenueCategory?'selected':''}>${esc(c)}</option>`).join('')}</select></label><button id="exportRevenue">匯出 CSV</button></div>
 <p class="sub">整批成本不按日期分攤，請勿加總不同期間的利潤。篩選會同步更新上方金額；多分類商品只計算一次。印製成本為整批總成本，修改後按儲存。販售單價列出歷史交易原價，未售出則顯示目前定價。</p>
 ${estimated?ui('<p class="notice">部分舊交易未保存訂單折扣分攤範圍，依現有活動重建；活動已移除時按全單分攤。交易總額保持不變。</p>'):''}
 ${productEarnings(rows)}
 <div class="tablewrap revenue-list"><table><thead><tr><th>商品編號</th><th>商品名稱</th><th class="print-cost-column">整批印製成本</th><th>售出數量</th><th>販售單價</th><th>折扣數量</th><th>總折扣</th><th>營收金額</th></tr></thead><tbody>${rows.map(r=>uiTemplate`<tr><td>${esc(r.sku)}</td><td>${esc(r.name)}</td><td class="print-cost-column" data-label="整批印製成本"><div class="print-cost-editor"><input data-print-cost="${r.id}" type="number" min="0" step="1" aria-label="${esc(r.name)}整批印製成本" value="${esc(costDrafts.get(r.id)??r.cost)}"></div></td><td data-label="售出">${r.qty}</td><td data-label="販售單價">${[...(r.prices.size?r.prices:new Set([r.price]))].sort((a,b)=>a-b).map(money).join(' / ')}</td><td data-label="折扣數量">${r.discountQty}</td><td data-label="總折扣">${money(r.discount)}</td><td><strong>${money(r.revenue)}</strong></td></tr>`).join('')}</tbody></table>${!rows.length?ui('<div class="empty">沒有符合的商品</div>'):''}</div><div class="cost-save-actions"><span class="sub" id="draftCount" role="status"></span><button class="primary" type="button" id="saveCosts" disabled>儲存全部成本</button></div><p class="sub">營收已扣除商品優惠、訂單折抵與優惠碼。訂單折扣按適用商品金額比例分配，整元餘數優先分給低價商品。折扣數量為有折扣的售出件數，同一件不重複計算。</p></section>`;
}
function revenueCsv(report){
 const cell=v=>'"'+String(typeof v==='string'&&/^[=+\-@\t\r]/.test(v)?"'"+v:v).replace(/"/g,'""')+'"';
 const rows=[...(report.scope?[report.scope]:[]),[ui('商品營收'),ui('總折扣'),ui('總成本'),ui('利潤')],[report.totals.revenue,report.totals.discount,report.totals.cost,report.totals.profit],[],[ui('商品編號'),ui('商品名稱'),ui('整批印製成本'),ui('售出數量'),ui('販售單價'),ui('折扣數量'),ui('總折扣'),ui('營收金額')],...report.rows.map(r=>[r.sku,r.name,r.cost,r.qty,[...(r.prices.size?r.prices:new Set([r.price]))].sort((a,b)=>a-b).join(' / '),r.discountQty,r.discount,r.revenue])];
 return '\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n');
}
function bindRevenue(){if(page!=='revenue')return;
 $('#revenueSearch').oninput=e=>{revenueQuery=e.target.value;render();$('#revenueSearch').focus()};$('#revenueCategory').onchange=e=>{revenueCategory=e.target.value;render()};
 const reportDrafts=()=>{$('#saveCosts').disabled=!costDrafts.size;$('#draftCount').textContent=costDrafts.size?ui('未儲存成本')+' · '+costDrafts.size:''};
 reportDrafts();
 document.querySelectorAll('[data-print-cost]').forEach(input=>input.oninput=()=>{
  const id=input.dataset.printCost;
  if(input.value===String(db.printCosts?.[id]||0))costDrafts.delete(id);
  else costDrafts.set(id,input.value);
  reportDrafts();
 });
 $('#saveCosts').onclick=()=>{if(saveCosts())render()};
 $('#exportRevenue').onclick=()=>{if(costDrafts.size)return toast(ui('請先儲存修改'));const blob=new Blob([revenueCsv(currentReport())],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='revenue-'+localDay(new Date())+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
}

const costDrafts=new Map();
function saveCosts(){
 if(!costDrafts.size)return true;
 const next=structuredClone(db);next.printCosts??={};
 for(const [id,value] of costDrafts){
  if(!value.trim()||!Number.isSafeInteger(+value)||+value<0){toast((db.products.find(p=>p.id===id)?.sku||'')+'　'+ui('成本請填 0 或正整數'));return false}
  next.printCosts[id]=Number(value);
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
