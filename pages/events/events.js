let previewEventId=null,eventFilter=null,eventMetric='revenue';
function hasEventCart(){return reviewCart||!!orderNote||Object.keys(manualCart).length>0}
function resetEventView(){
 previewEventId=null;stockFilter="";resetCart();lastSale=null;designDraft=null;category='所有';collapsed=innerWidth<801;
 query=inventoryQuery=inventoryCategory=managedSource=managedQuery=orderSearch=fromDay=toDay=revenueQuery=revenueCategory='';
 for(const s of [inventorySelection,managedCategorySelection,managedProductSelection,categoryDrafts,costDrafts])s.clear();
 categoryCreateDraft=null;eventFilter=null;
}
function eventName(e){return e.name==='初始活動'?ui(e.name):e.name}
function eventSummary(data,report=revenueReport(data)){
 const {rows,totals}=report;
 const categories=new Map(data.categories.map(c=>[c,{name:c,qty:0,revenue:0}]));
 const products=new Map(data.products.map(p=>[p.id,p]));
 for(const row of rows){
  const name=products.get(row.id).category||'';
  if(!categories.has(name))categories.set(name,{name,qty:0,revenue:0});
  const bucket=categories.get(name);
  bucket.qty+=row.qty;bucket.revenue+=row.revenue;
 }
 return {totals,parts:[...categories.values()].sort((a,b)=>b.revenue-a.revenue||b.qty-a.qty)};
}
// Give copied products independent internal IDs while retaining the displayed SKUs.
function copyEventCatalog(source){
 const data=fresh();
 for(const key of ['products','categories','categoryIds','hiddenCategories','coupons','promotions']){
  if(source[key]!==undefined)data[key]=structuredClone(source[key]);
 }
 const ids=new Map(data.products.map(p=>[p.id,uid()]));
 function rebind(rule){
  for(const req of rule.requires||[])req.id=ids.get(req.id);
 }
 for(const p of data.products){
  const remaining=stock(source,p);
  p.initial=Math.max(0,remaining);
  // A negative balance means the extra display item has already been sold.
  if(remaining<0)p.sellDisplay=false;
  p.id=ids.get(p.id);
  rebind(p);
 }
 for(const rule of data.promotions||[]){
  rule.id=uid();
  if(rule.productId)rule.productId=ids.get(rule.productId);
  for(const key of ['productIds','excludedProductIds']){
   if(rule[key])rule[key]=rule[key].map(id=>ids.get(id));
  }
  rebind(rule);
 }
 return data;
}
function eventForm(editing,sourceId=''){
 const current=selectedEvent(eventBook),day=localDay(new Date());
 const original=eventBook.events.find(e=>e.id===sourceId);
 const suggested=original?(eventName(original).slice(0,48)+' · '+ui('副本')):'';
 openModal(uiTemplate`<form id="eventForm">
  <h2>${ui(editing?'編輯活動資料':original?'複製活動':'新增活動')}</h2>
  <label>活動名稱（場次）<input name="eventName" maxlength="60" required value="${esc(editing?current.name:suggested)}"></label>
  <div class="event-dates"><label>開始日期<input required name="start" type="date" value="${editing?current.start:day}"></label>
  <label>結束日期<input required name="end" type="date" value="${editing?current.end:day}"></label></div>
  ${editing?'':uiTemplate`<fieldset><legend>活動資料</legend>
  <label><input type="radio" name="mode" value="empty" checked>從空白開始</label>
  <label><input type="radio" name="mode" value="copy">複製其他活動的商品、分類與優惠</label>
  <div id="copyOptions" hidden>
   <label>來源活動<select name="sourceEvent">${eventBook.events.map(e=>`<option value="${e.id}">${esc(eventName(e))} · ${e.start}</option>`).join('')}</select></label>
   <label><input name="reuseBanner" type="checkbox">沿用來源橫幅</label>
  <p>沿用來源活動的剩餘庫存與優惠碼，不複製交易紀錄與印製成本。來源活動不變。</p>
  </div>
  <label><input type="radio" name="mode" value="move">移入目前整份存檔</label>
  <div id="moveWarning" hidden><p>${esc(eventName(current))} · ${db.products.length} 件商品 · ${db.transactions.length} 筆交易</p>
  <p>移入後，原活動保留場次資訊與橫幅。所有活動仍共用同一份設計。</p></div></fieldset>`}
  ${eventFieldsHTML(editing?current.info:{})}
  <p id="eventError" role="alert"></p><div class="formactions"><button type="button" id="cancelEvent">取消</button><button type="submit" class="primary">${ui(editing?'儲存':'建立並切換')}</button></div></form>`);
 const form=$('#eventForm'),snapshot=storageSnapshot;
 const saveBanner=setupBanner(form,editing?current.info?.banner:null);
 $('#cancelEvent').onclick=closeModal;
 if(!editing){
  form.elements.sourceEvent.value=original?.id||current.id;
  if(original)form.elements.mode.value='copy';
  const showMode=()=>{
   const mode=form.elements.mode.value;
   $('#moveWarning').hidden=mode!=='move';
   $('#copyOptions').hidden=mode!=='copy';
   form.elements.sourceEvent.disabled=mode!=='copy';
   const reuse=form.elements.reuseBanner;
   reuse.disabled=!eventBook.events.find(e=>e.id===form.elements.sourceEvent.value)?.info?.banner;
   if(reuse.disabled)reuse.checked=false;
   form.querySelector('.banner-editor').hidden=mode==='copy'&&reuse.checked;
  };
  form.onchange=showMode;
  showMode();
  if(original)form.elements.eventName.select();
 }
 form.onsubmit=async ev=>{
  ev.preventDefault();
  const fields=new FormData(form),name=fields.get('eventName').trim(),start=fields.get('start'),end=fields.get('end');
  const error=s=>$('#eventError').textContent=ui(s);
  if(!name||eventBook.events.some(e=>(!editing||current.id!==e.id)&&e.name===name))return error('請填寫不重複的活動名稱');
  if(!validEventDay(start)||!validEventDay(end)||end<start)return error('請確認活動日期範圍');
  const move=fields.get('mode')==='move',copy=fields.get('mode')==='copy';
  const source=copy&&eventBook.events.find(e=>e.id===fields.get('sourceEvent'));
  if(copy&&!source)return error('請選擇來源活動');
  if(move&&!window.confirm(ui('確認移動整份存檔？原活動將清空。')))return;
  const next=editing?{...current,name,start,end}:{id:uid(),name,start,end,data:move?db:copy?copyEventCatalog(source.data):fresh()};
  const info={},assets=new Map();
  for(const key of ['venue','booth','note'])if(fields.get(key).trim())info[key]=fields.get(key).trim();
  try{
   if(copy&&fields.has('reuseBanner')&&source.info?.banner)info.banner=source.info.banner;
   else saveBanner(info,assets);
  }catch(err){return error(err.message)}
  delete next.info;
  if(Object.keys(info).length)next.info=info;
  const events=eventBook.events.map(e=>e!==current?e:editing?next:move?{...e,data:fresh()}:e);
  if(!editing)events.unshift(next);
  const submit=form.querySelector('[type=submit]');
  if(submit.disabled)return;
  submit.disabled=true;
  const saved=await commitMediaBook({...eventBook,active:next.id,events},assets,snapshot,
   ()=>form.isConnected&&$('#modal').open&&(editing||!hasEventCart()));
  submit.disabled=false;
  if(!saved)return error('活動未儲存，請確認儲存空間與其他分頁。');
  if(!editing)resetEventView();
  closeModal();render();
 };
}
function reportEvent(){
 return eventBook.events.find(e=>e.id===previewEventId)||selectedEvent(eventBook);
}
function eventsHTML(){
 if(previewMode)return uiTemplate`<section class="view"><p class="transaction">請先結束試用</p></section>`;
 const active=selectedEvent(eventBook),shown=reportEvent(),info=shown.info||{},today=localDay(new Date());
 const report=revenueReport(shown.data);
 const timeline=[...eventBook.events].sort((a,b)=>b.start.localeCompare(a.start));
 const place=[info.venue,info.booth].filter(Boolean).map(esc).join(' · ');
 return uiTemplate`<section class="view events-view">
  <div class="market-bar"><h2>活動列表 <small>(${timeline.length})</small></h2><button class="compare-open" data-op="compare">歷史場次比較</button><button class="primary" id="newEvent">＋ 新增活動</button></div>
  <div class="event-list">${timeline.map((e,index)=>{
   const {totals:t}=e===shown?report:revenueReport(e.data);
   const [year,month,day]=e.start.split('-');
   const heading=index===0||timeline[index-1].start.slice(0,4)!==year;
   const venue=[e.info?.venue,e.info?.booth].filter(Boolean).map(esc).join(' · ');
   const monthText=new Intl.DateTimeFormat(currentLocale(),{month:'short'}).format(new Date(2000,Number(month)-1,1));
   return uiTemplate`${heading?'<h3>'+year+'</h3>':''}
    <button class="market" type="button" data-event-id="${esc(e.id)}" aria-pressed="${e===shown}">
     <span class="date-block"><small>${monthText}</small><b>${day}</b></span>
     <span class="data"><span class="title"><strong>${esc(eventName(e))}</strong><small class="market-badge ${e===active?'on':''}">${ui(e===active?'使用中':e===shown?'僅預覽，未切換場次':'預覽報表')}</small></span>
     <span class="place">${venue}</span>
     <span class="sum"><span>總成本 ${money(t.cost)}</span><span>利潤 <b class="${profitClass(t.profit)}">${profitText(t.profit)}</b></span></span></span>
    </button>`
  }).join('')}</div>
  <div class="event-report" tabindex="-1">
  ${eventArtwork(shown)}
  <div class="row"><div><small class="report-mode">${ui(shown===active?'目前記帳場次':'僅預覽，未切換場次')}</small>
  <h2>${esc(eventName(shown))}</h2><span class="event-period">${shown.start===shown.end?shown.start.replaceAll("-","/"):shown.start+" – "+shown.end}</span> <small>${ui(today<shown.start?"籌備中":today>shown.end?"已結束":"活動期間")}</small></div>
  <div class="event-tools"><button type="button" data-copy-event="${esc(shown.id)}">複製活動</button>${shown===active?uiTemplate`<button id="editEvent">編輯活動資料</button><button id="deleteEvent" ${eventBook.events.length===1?'disabled':''}>刪除活動</button>`:
   uiTemplate`<button class="primary" id="activateEvent">設為目前場次</button>`}</div></div>
  ${place?`<p>${place}</p>`:''}
  ${info.note?`<p class="note-text">${esc(info.note)}</p>`:''}
  ${eventBook.events.length===1?ui('<p>至少需保留一筆活動。</p>'):''}
  <div class="event-stats">${eventTotals(report.totals)}</div>
  <div class="event-chart-head"><h3>商品分類佔比</h3><select id="eventMetric" aria-label="商品分類佔比"><option value="revenue">營收金額</option><option value="qty">售出數量</option></select></div>
  <p>勾選分類查看佔比。多分類商品只計入主分類，日期僅供標記。</p>
  <div id="eventChart"></div></div></section>`;
}
function profitClass(n){return n>0?'profit-positive':n<0?'profit-negative':''}
function eventTotals(t){
 return uiTemplate`<div>商品營收<strong>${money(t.revenue)}</strong></div><div>總成本<strong>${money(t.cost)}</strong></div><div>利潤<strong class="${profitClass(t.profit)}">${profitText(t.profit)}</strong></div>`;
}
function drawEventChart(parts){
 const selected=parts.filter(p=>!eventFilter||eventFilter.has(p.name));
 const sum=key=>selected.reduce((n,p)=>n+p[key],0);
 const total=sum(eventMetric),segments=[];
 let cursor=0;
 const rows=parts.map((p,i)=>{
  const checked=selected.includes(p);
  const color=chartSeriesColor(i);
  const share=checked&&total?p[eventMetric]/total*100:0;
  if(share){segments.push(color+' '+cursor+'% '+(cursor+share)+'%');cursor+=share}
  return `<tr><td><label><input type="checkbox" data-part="${i}" ${checked?'checked':''}><i style="background:${color}"></i>${esc(p.name||ui('未分類'))}</label></td><td>${p.qty}</td><td>${money(p.revenue)}</td><td>${checked?share.toFixed(1)+'%':'—'}</td></tr>`
 }).join('');
 const chart=$('#eventChart');
 chart.innerHTML=uiTemplate`<div class="event-ring ${total?'has-sales':'empty-ring'}" style="--sales-slices:${total?'conic-gradient('+segments.join(',')+')':'var(--line)'}"><div aria-live="polite"><span>${ui(eventMetric==='qty'?'售出數量':'商品營收')}</span><strong ${eventMetric==='qty'?'data-sales-count aria-hidden="true"':''}>${eventMetric==='qty'?total:money(total)}</strong></div></div>
 <div><div class="row"><strong>已選營收　${money(sum('revenue'))}</strong><button id="allParts">${ui(selected.length===parts.length?'取消全選':'全選')}</button></div>
 <table><thead><tr><th>商品分類</th><th>售出</th><th>營收</th><th>佔比</th></tr></thead><tbody>${rows}</tbody></table>
 ${parts.length?'':ui('<p>新增商品後即可查看分類統計。</p>')}</div>`;
 if(eventMetric==='qty'&&total){
  const ring=chart.querySelector('.event-ring');
  ring.querySelector('div').setAttribute('role','status');
  ring.querySelector('div').setAttribute('aria-label',ui('售出數量')+' '+total);
  countRingSales(ring,total);
 }
 $('#allParts').disabled=!parts.length;
 $('#allParts').onclick=()=>{eventFilter=selected.length===parts.length?new Set():null;drawEventChart(parts);$('#allParts').focus({preventScroll:true})};
 chart.querySelectorAll('[data-part]').forEach(box=>box.onchange=()=>{
  eventFilter=new Set(Array.from(chart.querySelectorAll('[data-part]:checked'),n=>parts[n.dataset.part].name));
  drawEventChart(parts);chart.querySelectorAll('[data-part]')[box.dataset.part].focus({preventScroll:true});
 });
}
function bindEvents(){
 if(page!=='events'||previewMode)return;
 const blocked=()=>{if(!hasEventCart())return false;toast(ui('請先完成結帳或清空購物袋，再切換活動。'));return true};
 $('#newEvent').onclick=()=>{if(!blocked())eventForm(false)};
 if($('#deleteEvent'))$('#deleteEvent').onclick=()=>{if(!blocked())deleteCurrentEvent()};
 document.querySelectorAll('[data-copy-event]').forEach(b=>b.onclick=()=>{
  if(!blocked())eventForm(false,b.dataset.copyEvent);
 });
 if($('#editEvent'))$('#editEvent').onclick=()=>eventForm(true);
 const shown=reportEvent();
 loadBannerPreviews($('.events-view'));
 document.querySelectorAll('[data-event-id]').forEach(b=>b.onclick=()=>{
  previewEventId=b.dataset.eventId;
  const offset=$('.event-list').scrollTop;
  eventFilter=null;render();
  $('.event-list').scrollTop=offset;
  const panel=$('.event-report');
  panel.focus({preventScroll:true});slidePanel(panel);
  if(innerWidth<=1000)panel.scrollIntoView({block:'start'});
 });
 if($('#activateEvent'))$('#activateEvent').onclick=()=>{
  if(blocked())return;
  if(saveBook({...eventBook,active:shown.id})){
   resetEventView();render();slidePanel($('.event-report'));
   toast(ui('已切換活動')+' · '+eventName(shown));
  }
 };
 const {parts}=eventSummary(shown.data);
 $('#eventMetric').value=eventMetric;
 $('#eventMetric').onchange=e=>{eventMetric=e.target.value;drawEventChart(parts)};
 drawEventChart(parts);
}

function deleteCurrentEvent(){
 if(eventBook.events.length<2||previewMode)return;
 const current=selectedEvent(eventBook),events=eventBook.events.filter(e=>e!==current);
 const snapshot=storageSnapshot;
 openModal(uiTemplate`<h2>刪除活動 · 1 / 2</h2>
 <p><strong>${esc(eventName(current))}</strong> · ${db.products.length} 件商品 · ${db.transactions.length} 筆交易</p>
 <p>刪除後，該場商品、圖片、交易、優惠與成本將全數移除，無法復原。共用設計會保留。需要先備份嗎？</p>
 <div class="formactions"><button id="cancelDeletion">取消</button><button id="backupEvents">先匯出全部活動</button><button id="continueDeletion">繼續刪除</button></div>`);
 $('#cancelDeletion').onclick=closeModal;
 $('#backupEvents').onclick=exportData;
 $('#continueDeletion').onclick=()=>{
  openModal(uiTemplate`<h2>最後確認 · 2 / 2</h2><p>永久刪除活動及全部內容？</p>
   <p><strong>${esc(eventName(current))}</strong> · ${current.start} – ${current.end}</p>
   <p>切換活動 → ${esc(eventName(events[0]))}</p>
   <div class="formactions"><button id="stopDeletion">取消</button><button id="confirmDeletion">永久刪除</button></div>`);
  $('#stopDeletion').focus();
  $('#stopDeletion').onclick=closeModal;
  $('#confirmDeletion').onclick=()=>{
   if(snapshot!==storageSnapshot||selectedEvent(eventBook)!==current||!events.length)return;
   if(saveBook({...eventBook,active:events[0].id,events})){
    const key=current.info?.banner;
    if(key&&!bannerKeys(eventBook).has(key))void removeBanners([key]);
    resetEventView();closeModal();render();toast(ui('已刪除活動'));
   }
  };
 };
}
