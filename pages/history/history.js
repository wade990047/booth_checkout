// pages/history/history.js

let selectedReceipt=null;
function receiptHTML(t,voided=false,panel=false){
 const lines=panel?[]:sortProductItems(t.items).map(i=>`<div class="receipt-line">
  <span>${esc(i.sku)}　${esc(i.name)} × ${i.qty}</span>
  <strong>${money(i.total)}</strong>
  <span class="receipt-unit">${itemPriceText(i)}</span>
 </div>`);
 return uiTemplate`<article class="transaction receipt-paper">
  <div class="row">${panel?'':`<strong>#${String(t.number).padStart(4,'0')}</strong>`}<span>${dateText(t.date)}</span></div>
  <div class="details">
   ${lines.join('')}
   ${t.offers.map(o=>uiTemplate`<div>✦ ${esc(o.name)}：折抵 ${money(o.saving)}</div>`).join('')}
   ${t.coupon?uiTemplate`<div>優惠碼 ${esc(t.coupon.code)}：折抵 ${money(t.discount)}</div>`:''}
   <div class="row receipt-sum"><strong>整單金額</strong><strong>${money(t.total)}</strong></div>
  </div>
  <div class="transaction-note"><strong>訂單備註</strong><div class="note-text">${t.note?esc(t.note):ui('尚未填寫備註')}</div></div>
  ${voided?'':uiTemplate`<div class="row receipt-actions"><button data-op="void" data-id="${esc(t.id)}">作廢訂單</button><button data-action="editTxNote" data-id="${esc(t.id)}">編輯備註</button>
   <button class="danger icon" data-action="deleteTx" data-id="${esc(t.id)}">刪除並返還庫存</button></div>`}
 </article>`;
}
function receiptPanel(t){
 const catalog=new Map(db.products.map(p=>[p.id,p]));
 return uiTemplate`<div class="inspect-head"><div>交易明細<h2>#${String(t.number).padStart(4,'0')}</h2></div><strong>${money(t.total)}</strong></div>
 ${sortProductItems(t.items).map(i=>`<div class="inspect-line">${catalog.get(i.id)?.image?`<img alt="" loading="lazy" src="${esc(catalog.get(i.id).image)}">`:'<span aria-hidden="true"></span>'}
 <span>${esc(i.sku)}　${esc(i.name)} × ${i.qty}<small>${itemPriceText(i)}</small></span><b>${money(i.total)}</b></div>`).join('')}
 ${receiptHTML(t,false,true)}`;
}
function receiptList(orders){
 if(!orders.length)return '';
 const sorted=[...orders].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||b.number-a.number);
 const current=sorted.find(t=>t.id===selectedReceipt)||sorted[0];
 const groups=new Map();
 for(const order of sorted){
  const date=dateText(order.date),key=date.slice(0,13)+':00';
  if(!groups.has(key))groups.set(key,{buttons:[],total:0});
  const group=groups.get(key);
  group.total+=order.total;
  group.buttons.push(uiTemplate`<button data-receipt="${esc(order.id)}" aria-pressed="${order===current}" aria-controls="orderDetail">
   <time>${date.slice(-5)}</time><span><b>#${String(order.number).padStart(4,'0')}</b>　${order.items.reduce((s,i)=>s+i.qty,0)} 件${order.note?`<small>${esc(order.note)}</small>`:''}</span>
   <strong>${money(order.total)}</strong></button>`);
 }
 const timeline=[...groups].map(([key,g])=>uiTemplate`<div class="hour"><b>${key}</b><small>${g.buttons.length} 筆 · ${money(g.total)}</small></div>${g.buttons.join('')}`).join('');
 return `<div class="journal"><div class="trail">${timeline}</div><div class="inspect receipt-detail" id="orderDetail" tabindex="-1">${receiptPanel(current)}</div></div>`;
}
function bindReceipts(){
 const list=$('.journal .trail');
 if(!list)return;
 list.onclick=e=>{
  const button=e.target.closest('[data-receipt]');
  if(!button)return;
  const t=db.transactions.find(item=>item.id===button.dataset.receipt);
  if(!t)return;
  selectedReceipt=t.id;
  list.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
  button.setAttribute('aria-pressed','true');
  const panel=$('.receipt-detail');
  panel.innerHTML=receiptPanel(t);
  panel.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action,b.dataset.id));
  applyButtonDesign(panel);slidePanel(panel);
  if(innerWidth<=850){panel.focus({preventScroll:true});panel.scrollIntoView({block:'nearest'})}
 };
}
function historyHTML(){const recordCount=db.transactions.length+(db.voids?.length||0);const orders=periodOrders().filter(t=>[String(t.number).padStart(4,"0"),t.note,...t.items.flatMap(i=>[i.name,i.sku])].join(" ").toLowerCase().includes(orderSearch.trim().replace(/^#/,"").toLowerCase()));return uiTemplate`<section class="view records">${periodHTML()}${voidList()}<div class="stats"><div class="stat"><span class="sub">篩選總額</span><strong>${money(orders.reduce((s,t)=>s+t.total,0))}</strong></div><div class="stat"><span class="sub">交易筆數</span><strong>${orders.length}</strong></div><div class="stat"><span class="sub">售出件數</span><strong>${orders.reduce((s,t)=>s+t.items.reduce((a,i)=>a+i.qty,0),0)}</strong></div></div>${receiptList(orders)||ui('<p class="empty">沒有符合的交易</p>')}<p class="sub">刪除交易會返還庫存。下一筆編號為目前最大編號 + 1；既有交易編號保持不變。</p><details class="danger-zone"><summary>本場全部交易 · ${recordCount} 筆交易</summary><button class="danger" data-action="deleteAllTx" ${recordCount?"":"disabled"}>刪除所有紀錄</button></details></section>`}

function confirmDeleteAllTransactions(){
 const count=db.transactions.length+(db.voids?.length||0);
 if(!count)return;
 confirmDialog(ui('刪除所有交易紀錄？（1/2）'),uiTemplate`目前共有 ${count} 筆交易。${db.voids?.length?ui("含作廢紀錄，已作廢的商品不會再次回補。"):""}刪除後會返還所有商品庫存，建議先匯出備份。`,()=>{
  confirmDialog(ui('最後確認：永久刪除全部交易（2/2）'),ui('此操作無法直接復原。所有交易明細將移除、庫存返還，下一筆交易編號從 1 開始。'),()=>{
   const next=structuredClone(db);next.transactions=[];delete next.voids;if(persist(next)){render();toast(ui('所有交易已刪除，庫存已返還'))}
  });
 });
}

function updateTransactionNote(data,id,note){
 if(typeof note!=='string'||note.length>2000)throw Error('備註最多 2000 字');
 const next=structuredClone(data),transaction=next.transactions.find(t=>t.id===id);if(!transaction)throw Error('找不到此交易紀錄');transaction.note=note;return next;
}
function editTransactionNote(id){
 const transaction=db.transactions.find(t=>t.id===id);if(!transaction)return toast(ui('找不到此交易紀錄'));
 openModal(uiTemplate`<h2>編輯訂單備註 #${String(transaction.number).padStart(4,'0')}</h2><form id="transactionNoteForm"><label class="field">訂單備註<textarea id="transactionNote" rows="5" maxlength="2000" placeholder="可填寫付款方式、取貨安排或其他事項；可留白。">${esc(transaction.note||'')}</textarea></label><p class="sub">最多 2000 字，儲存後會隨備份保留。</p><div class="formactions"><button type="button" id="cancelTransactionNote">取消</button><button class="primary" type="submit">儲存備註</button></div></form>`);
 $('#cancelTransactionNote').onclick=closeModal;
 $('#transactionNoteForm').onsubmit=e=>{e.preventDefault();try{const next=updateTransactionNote(db,id,$('#transactionNote').value);if(persist(next)){closeModal();render();toast(ui('訂單備註已儲存'))}}catch(error){toast(ui(error.message))}};
 $('#transactionNote').focus();
}

let orderSearch='',fromDay='',toDay='';
function localDay(date){return dateText(date).slice(0,10).replaceAll('/','-')}
function periodOrders(){
 if(!fromDay&&!toDay)return db.transactions;
 return db.transactions.filter(t=>{
  const day=localDay(t.date);
  return (!fromDay||day>=fromDay)&&(!toDay||day<=toDay);
 });
}
function periodHTML(showSearch=true){
 return uiTemplate`<div class="filters">
 <button id="periodAll" aria-pressed="${!fromDay&&!toDay}">全部期間</button>
 <button id="periodToday" aria-pressed="${!!fromDay&&fromDay===toDay&&fromDay===localDay(new Date())}">今天</button>
 <label>從 <input type="date" id="fromDay" value="${fromDay}"></label>
 <label>至 <input type="date" id="toDay" value="${toDay}"></label>
 ${showSearch&&typeof page!=='undefined'&&page==='history'?uiTemplate`<input type="search" id="orderSearch" aria-label="搜尋訂單" placeholder="單號、商品、編號或備註" value="${esc(orderSearch)}">`:''}</div>`;
}
function bindPeriod(){
 function changePeriod(){
  const from=selectionOrigin('.filters button[aria-pressed=true]');
  render();slideSelection(from);
  slidePanel($('.sales-plot, .view .stats'));
 }
 $('#periodAll').onclick=()=>{fromDay=toDay='';changePeriod()};
 $('#periodToday').onclick=()=>{fromDay=toDay=localDay(new Date());changePeriod()};
 $('#fromDay').onchange=$('#toDay').onchange=()=>{
  fromDay=$('#fromDay').value;toDay=$('#toDay').value;
  if(fromDay&&toDay&&fromDay>toDay)[fromDay,toDay]=[toDay,fromDay];
  changePeriod();
 };
 if($('#orderSearch'))$('#orderSearch').oninput=e=>{
  orderSearch=e.target.value;const pos=e.target.selectionStart;render();
  $('#orderSearch').focus();$('#orderSearch').setSelectionRange(pos,pos);
 };
}


// Report quantities follow transaction history, including automatic gifts.
const salesView={event:null,category:'',ids:new Set(),chart:'ring',metric:'all'};
function salesValue(item,metric){
 if(metric==='revenue')return item.revenue;
 if(metric==='all')return item.qty;
 if(metric==='paid')return item.original>0?(item.unit>0?item.qty:item.regularQty||0):0;
 if(item.giftQty==null&&item.unit===0&&item.discountQty!==0)return null;
 return item.giftQty||0;
}
function salesRows(data,orders,category,ids,metric='all'){
 const counts=new Map();
 for(const order of orders)for(const item of metric==='revenue'?allocateTransactionRevenue(order,data):order.items){
  counts.set(item.id,(counts.get(item.id)||0)+(salesValue(item,metric)??0));
 }
 return sortProductItems(data.products.filter(p=>ids.size?ids.has(p.id):!category||inCategory(p,category)))
  .map(p=>({id:p.id,sku:p.sku,name:p.name,qty:counts.get(p.id)||0}))
  .sort((a,b)=>b.qty-a.qty);
}
// Period totals cover the whole event selection. Product filters only affect the plot below.
function periodSummaryHTML(orders){
 let amount=0,count=0;
 const hours=new Map();
 for(const order of orders){
  amount+=order.total;
  for(const item of order.items)count+=item.qty;
  const hour=new Date(order.date).getHours();
  hours.set(hour,(hours.get(hour)||0)+order.total);
 }
 const summary=[['期間營收',money(amount)],['交易筆數',orders.length.toLocaleString()],['售出件數',count.toLocaleString()],['平均客單價',money(orders.length?Math.round(amount/orders.length):0)]];
 const peak=Math.max(...hours.values(),1);
 const bars=[...hours].sort(([a],[b])=>a-b).map(([hour,value])=>
  `<div><b>${value.toLocaleString()}</b><i class="${value===peak?'best':''}" style="height:${value/peak*122}px"></i>${String(hour).padStart(2,'0')}:00</div>`).join('');
 const recent=[...orders].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)||b.number-a.number).slice(0,4);
 const multipleDays=recent.some(t=>localDay(t.date)!==localDay(recent[0].date));
 const receipts=recent.map(t=>{
  const time=new Date(t.date).toTimeString().slice(0,5);
  return `<div><b>#${String(t.number).padStart(4,'0')}</b><span>${multipleDays?localDay(t.date).slice(5)+' ':''}${time}</span><b>${money(t.total)}</b></div>`;
 }).join('');
 const empty=ui('沒有符合的交易');
 return uiTemplate`<div class="period-summary">
  <div class="kpis">${summary.map(([label,value])=>`<div>${ui(label)}<b>${value}</b></div>`).join('')}</div>
  <div class="split"><article class="peak"><div class="cap"><h2>各時段營收</h2><b>${money(amount)}</b></div>
   ${bars?`<div class="hours" tabindex="0" role="group" aria-label="${ui('各時段營收')}">${bars}</div>`:`<p>${empty}</p>`}
  </article><article class="recent"><div class="cap"><h2>最近交易</h2><button id="allReceipts">查看全部 →</button></div>${receipts||`<p>${empty}</p>`}</article></div>
 </div>`;
}
function salesOverviewHTML(){
 const view=salesView;
 if(view.event!==eventBook.active){
  view.event=eventBook.active;view.chart='ring';view.metric='all';view.ids.clear();view.category='';
 }
 const ids=new Set(db.products.map(p=>p.id));
 for(const id of view.ids)if(!ids.has(id))view.ids.delete(id);
 if(!db.categories.includes(view.category))view.category='';
 const orders=periodOrders();
 return uiTemplate`<section class="view sales-overview">
  ${periodHTML(false)}
  ${periodSummaryHTML(orders)}
  ${salesCardHTML(orders)}
 </section>`;
}
function salesCardHTML(orders){
 const view=salesView;
 const rows=salesRows(db,orders,view.category,view.ids,view.metric);
 const shown=new Set(rows.map(r=>r.id));
 let unknown=0;
 if(view.metric==='gift'){
  for(const order of orders)for(const i of order.items){
   if(shown.has(i.id)&&salesValue(i,view.metric)===null)unknown+=i.discountQty??i.qty;
  }
 }
 const metrics={all:'售出件數',paid:'付費商品件數',gift:'贈送數量',revenue:'商品營收'};
 const formatted=n=>view.metric==='revenue'?money(n):n.toLocaleString();
 const total=rows.reduce((sum,p)=>sum+p.qty,0);
 const ring=view.chart==='ring';
 const color=chartSeriesColor;
 let sum=0;
 const stops=rows.filter(p=>p.qty).map((p,i)=>{
  const start=sum;sum+=p.qty;
  return `${color(i)} ${100*start/total}% ${100*sum/total}%`;
 });
 const quantity=ui(metrics[view.metric]);
 const chart=rows.map((p,i)=>{
  const ratio=total?p.qty/total:0;
  const share=ratio&&ratio<.001?'&lt;0.1%':(100*ratio).toLocaleString(undefined,{maximumFractionDigits:1})+'%';
  return `<li class="sales-row">
   <div class="sales-name">${ring?`<span class="sales-dot" style="background:${color(i)}"></span>`:''}<span><small>${esc(p.sku)}</small>${esc(p.name)}</span></div>
   ${ring?'':`<div aria-hidden="true" class="sales-track"><div style="width:${total?100*p.qty/rows[0].qty:0}%"></div></div>`}
   <strong>${formatted(p.qty)}</strong><span class="sales-share">${share}</span>
  </li>`;
 }).join('');
 return uiTemplate`<article class="sales-card">
   <div class="sales-controls">
    <label>統計項目<select id="salesMetric">${Object.entries(metrics).map(([key,name])=>`<option value="${key}" ${view.metric===key?'selected':''}>${ui(name)}</option>`).join('')}</select></label>
    <label>商品分類<select id="salesCategory">
     ${view.ids.size?ui('<option value="" disabled selected>自選商品</option>'):''}
     <option value="">所有分類</option>
     ${db.categories.map(c=>`<option value="${esc(c)}" ${!view.ids.size&&view.category===c?'selected':''}>${esc(c)}</option>`).join('')}
    </select></label>
    <button id="salesPick" ${db.products.length?'':'disabled'}>選擇商品比較${view.ids.size?' ('+view.ids.size+')':''}</button>
    ${view.ids.size?ui('<button id="salesClear">清除選取</button>'):''}
   </div>
   <div class="sales-heading">
    <div aria-live="polite"><h2>${ui(view.metric==="revenue"?"商品營收":"商品銷量")}</h2><span>${quantity} <b id="salesTotal">${formatted(total)}</b></span></div>
    <div class="sales-types" role="group" aria-label="圖表類型">
     <button data-chart="ring" aria-pressed="${ring}"><svg aria-hidden="true" viewBox="0 0 20 20"><circle cx="10" cy="10" r="7"/><path d="M10 3v7l6 3"/></svg>圓環圖</button>
     <button data-chart="bar" aria-pressed="${!ring}"><svg aria-hidden="true" viewBox="0 0 20 20"><path d="M4 16V9m6 7V3m6 13v-5"/></svg>長條圖</button>
    </div>
   </div>
   ${!rows.length?ui('<p class="sales-empty">沒有符合的商品</p>'):!total?ui('<p class="sales-empty">所選期間沒有銷量</p>'):''}
   <div class="sales-plot ${ring&&total?'with-ring':''}">
    ${ring&&total?`<div class="sales-ring" data-total="${total}" aria-hidden="true" style="--sales-slices:conic-gradient(${stops.join(',')})"><div><b data-sales-count>${formatted(total)}</b>${quantity}</div></div>`:''}
    <ol aria-label="各商品銷量與佔比">${chart}</ol>
   </div>
   <p class="sales-note">${ui(view.metric==='all'?'含贈品，佔比依目前顯示的商品計算。':view.metric==='paid'?'以商品優惠後單價大於零計算，不含訂單與優惠碼折抵。':'佔比依目前顯示的商品計算。')}</p>
   ${unknown?uiTemplate`<p class="notice">未能辨識贈品的舊交易已排除 · ${unknown} 件</p>`:''}
  </article>`;
}
// The visible counter follows the same eased timeline as the ring.
// The accessible total stays final, so screen readers don't announce every frame.
function countRingSales(ring,total){
 if(!ring||total<=1||!workspaceMotionAllowed())return;
 const sweep=ring.getAnimations?.({subtree:true}).find(animation=>animation.animationName==='sales-sweep');
 if(!sweep)return;
 const number=ring.querySelector('[data-sales-count]');
 const format=new Intl.NumberFormat(currentLocale());
 // Limit jumps on slow frames, while keeping large totals bounded.
 const step=Math.ceil(total/36);
 let last=1;
 number.textContent='1';
 function tick(){
  if(!ring.isConnected)return;
  const progress=sweep.effect.getComputedTiming().progress;
  if(sweep.playState==='idle'||!workspaceMotionAllowed()){
   number.textContent=format.format(total);
   return;
  }
  const target=1+Math.floor((progress??1)*(total-1));
  const next=Math.min(last+step,target);
  if(next!==last){last=next;number.textContent=format.format(next)}
  if(last<total)requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
}
function bindSalesOverview(){
 $('#allReceipts').onclick=()=>{
  orderSearch='';selectedReceipt=null;
  requestPageChange('history','');
 };
 bindSalesCard();
}
function bindSalesCard(){
 const ring=$('.sales-ring');
 if(ring&&salesView.metric!=='revenue')countRingSales(ring,Number(ring.dataset.total));
 const view=salesView;
 function update(selector,from){
  const y=window.scrollY;
  // Keep the period summary mounted so its hourly bars and scroll position stay intact.
  $('.sales-card').outerHTML=salesCardHTML(periodOrders());
  bindSalesCard();
  applyButtonDesign($('.sales-card'));
  window.scrollTo(0,y);
  slidePanel($('.sales-plot'),'X',10*slideSelection(from));
  $(selector)?.focus({preventScroll:true});
 }
 $('#salesMetric').onchange=e=>{view.metric=e.target.value;update('#salesMetric')};
 $('#salesCategory').onchange=e=>{
  view.category=e.target.value;view.ids.clear();update('#salesCategory');
 };
 document.querySelectorAll('[data-chart]').forEach(button=>button.onclick=()=>{
  if(view.chart===button.dataset.chart)return;
  const from=selectionOrigin('[data-chart][aria-pressed=true]');
  view.chart=button.dataset.chart;update('[data-chart="'+view.chart+'"]',from);
 });
 if($('#salesClear'))$('#salesClear').onclick=()=>{view.ids.clear();update('#salesPick')};
 $('#salesPick').onclick=()=>{
  const selected=new Set(view.ids);
  const products=sortProductItems(db.products);
  openModal(uiTemplate`<h2>選擇商品比較</h2>
   <input type="search" id="salesSearch" placeholder="搜尋商品名稱、編號" aria-label="搜尋商品名稱、編號">
   <div id="salesChoices"></div>
   <div class="formactions"><button id="salesCancel">取消</button><button id="salesApply" class="primary">套用</button></div>`);
  const apply=$('#salesApply');
  function refresh(){
   apply.disabled=!selected.size;apply.textContent=ui('套用')+' ('+selected.size+')';
  }
  function search(){
   const term=$('#salesSearch').value.trim().toLowerCase();
   const matches=products.filter(p=>(p.sku+' '+p.name).toLowerCase().includes(term));
   $('#salesChoices').innerHTML=matches.map(p=>`<label><input type="checkbox" value="${esc(p.id)}" ${selected.has(p.id)?'checked':''}><span>${esc(p.sku)}　${esc(p.name)}</span></label>`).join('')||ui('沒有符合的商品');
  }
  $('#salesSearch').oninput=search;
  $('#salesChoices').onchange=({target})=>{if(target.checked)selected.add(target.value);else selected.delete(target.value);refresh()};
  $('#salesCancel').onclick=closeModal;
  apply.onclick=()=>{view.ids=selected;closeModal();update('#salesPick')};
  search();refresh();
 };
}

function voidList(){
 if(!db.voids?.length)return '';
 return uiTemplate`<details class="voids"><summary>作廢紀錄 (${db.voids.length})</summary>
 ${[...db.voids].reverse().map(v=>`<article><p><b>${ui('已作廢')} · ${dateText(v.date)}</b>　${esc(v.reason)}</p>${receiptHTML(v.order,true)}</article>`).join('')}</details>`;
}
