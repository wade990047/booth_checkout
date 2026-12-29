let inventoryQuery='',inventorySelection=new Set(),inventoryCategory='';
let stockFilter='',lowLimit=3;
function stockState(p,n=stock(db,p)){
 if(p.saleState)return p.saleState;
 if(n<0)return 'soldDisplay';
 if(!n)return sellsDisplay(p)?'display':'sold';
 return n<=lowLimit?'low':'normal';
}
const stockLabels={paused:'暫停販售',archived:'已封存',normal:'可販售',low:'一般庫存偏低',display:'僅展示品',sold:'已售完',soldDisplay:'展示品已售'};
function stockTag(p,n){
 const state=stockState(p,n);
 return `<small class="stock-tag ${state}">${ui(stockLabels[state])}</small>`;
}
function stockTools(){
 return uiTemplate`<select id="stockFilter" aria-label="庫存狀態">
 <option value="">全部庫存狀態</option>
 ${Object.entries(stockLabels).map(([key,label])=>`<option value="${key}" ${stockFilter===key?'selected':''}>${ui(label)}</option>`).join('')}
 </select><label class="low-limit">低庫存上限<input id="lowLimit" type="number" min="0" max="99999" step="1" value="${lowLimit}"></label>`;
}
function filteredInventory(levels){
 const term=inventoryQuery.trim().toLowerCase();
 return db.products.filter(p=>(!inventoryCategory||inCategory(p,inventoryCategory))&&
  (!stockFilter||stockState(p,levels?.get(p.id).remaining)===stockFilter)&&(p.name+' '+p.sku).toLowerCase().includes(term));
}
function inventoryFilterHTML(id){return uiTemplate`<label class="inventory-filter">顯示分類<select id="${id}"><option value="">所有分類</option>${db.categories.map(c=>`<option value="${esc(c)}" ${inventoryCategory===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`}
function changeInventoryCategory(value){inventoryCategory=value;inventorySelection.clear()}
function selectedDisplayOn(){return inventorySelection.size>0&&db.products.filter(p=>inventorySelection.has(p.id)).every(sellsDisplay)}

// pages/inventory/inventory.js

// Overlap the two states so the larger translation always determines layout.
function fixedStateText(on,off,enabled){
 return `<span class="fixed-state"><span aria-hidden="${!enabled}">${esc(on)}</span><span aria-hidden="${enabled}">${esc(off)}</span></span>`;
}
function displaySwitch(p,editor=false,remaining){
 const text=editor?ui('販售展示品'):(remaining??stock(db,p))<0?ui('展示品已售'):fixedStateText(ui('展示品可售 1'),ui('展示品不販售'),sellsDisplay(p));
 const attrs=editor?'name="allowDisplay"':`data-display="${esc(p.id)}"`;
 const name=editor?ui('販售展示品'):p.name+' · '+ui('販售展示品');
 return `<label class="display-switch"><input type="checkbox" role="switch" ${attrs} aria-label="${esc(name)}" ${sellsDisplay(p)?'checked':''}><span class="switch-track" aria-hidden="true"></span>${text}</label>`;
}
function bindDisplaySlide(input){
 let drag=null,ignoreClick=false;
 const track=input.nextElementSibling;
 function finish(event){
  if(!drag||event.pointerId!==drag.id)return;
  const state=drag;
  drag=null;
  track.style.removeProperty('--thumb-x');
  track.classList.remove('sliding');
  if(event.type!=='pointerup'||!state.moved)return;
  // Native tap/Space still use the checkbox. A drag commits once on release.
  ignoreClick=true;
  if(input.checked!==state.on){
   input.checked=state.on;
   input.dispatchEvent(new Event('change',{bubbles:true}));
  }
 }
 input.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  ignoreClick=false;
  const rect=track.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientX>rect.right)return;
  drag={id:e.pointerId,start:e.clientX,moved:false,on:input.checked};
  input.setPointerCapture(e.pointerId);
 };
 input.onpointermove=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.start;
  if(!drag.moved&&Math.abs(dx)<4)return;
  drag.moved=true;
  const x=Math.max(0,Math.min(20,(input.checked?20:0)+dx));
  drag.on=x>=10;
  track.classList.add('sliding');
  track.style.setProperty('--thumb-x',x+'px');
 };
 input.onpointerup=input.onpointercancel=input.onlostpointercapture=finish;
 input.onclick=e=>{
  if(ignoreClick&&e.detail!==0)e.preventDefault();
  ignoreClick=false;
 };
}
function updateInventoryDisplay(input,p){
 const row=input.closest('.inspector');
 const states=row.querySelectorAll('.display-switch .fixed-state span');
 states.forEach((span,i)=>span.setAttribute('aria-hidden',String(i===0?!p.sellDisplay:p.sellDisplay)));
 if(stockFilter&&stockState(p)!==stockFilter){render();return}
 const active=$('[data-focus-item][aria-pressed=true]');
 for(const node of [row,active]){
  node.querySelector('.stock-tag').outerHTML=stockTag(p);
  node.querySelector('.stock-count').textContent=availableStock(db,p);
 }
 const levels=stockSnapshot(db),items=filteredInventory(levels);
 $('#availableTotal').textContent=items.reduce((sum,item)=>sum+levels.get(item.id).available,0);
 $('#stockWarnings').textContent=warningCount(items,levels);
 const bulk=$('[data-action="displayToggle"]');
 if(bulk)bulk.innerHTML=bulkDisplayText();
 refreshGiftCart();
 const notice=$('.workspace > .notice');
 if(reviewCart&&!notice)$('.subnav').insertAdjacentHTML('beforebegin',ui('<div class="notice" role="status">這筆訂單已變更 · 請回現場結帳核對</div>'));
 if(!reviewCart)notice?.remove();
}
function bulkDisplayText(){
 return fixedStateText(ui("所選商品：關閉展示品"),ui("所選商品：開啟展示品"),selectedDisplayOn());
}
let stockFocus='';
function warningCount(items,levels){
 return items.filter(p=>['low','display','sold','soldDisplay'].includes(stockState(p,levels.get(p.id).remaining))).length;
}
function stockBrowser(items,levels){
 if(!items.length)return `<div class="empty">${ui(db.products.length?'沒有符合的商品':'新增商品後，庫存資料會自動出現在這裡。')}</div>`;
 const focus=items.find(p=>p.id===stockFocus)||items[0];
 const show=k=>visible.includes(k);
 const art=p=>`<img alt="" loading="lazy" src="${esc(p.image||illustration(0))}">`;
 const tag=p=>stockTag(p,levels.get(p.id).remaining);
 const label=p=>`<small>${[show('sku')&&esc(p.sku),show('category')&&esc(productCategories(p).join('、')||ui('無分類'))].filter(Boolean).join(' · ')}</small>${show('name')||!show('sku')?`<b>${esc(p.name)}</b>`:''}`;
 const rows=items.map((p,i)=>uiTemplate`<div class="stock-tab" style="--position:${i*2}">
  <label><input type="checkbox" data-inventory-select="${esc(p.id)}" aria-label="選取 ${esc(p.name)}" ${inventorySelection.has(p.id)?'checked':''}></label>
  <button data-focus-item="${esc(p.id)}" aria-pressed="${focus===p}" aria-controls="stockInspector">${art(p)}<span>${label(p)}</span><span>${tag(p)}<b>可售 <span class="stock-count">${levels.get(p.id).available}</span></b></span></button>
 </div>`).join('');
 const x=levels.get(focus.id),id=esc(focus.id);
 const stats=[['initial','起始庫存',focus.initial],['sold','販售數量',x.sold],['current','一般剩餘',Math.max(0,x.remaining)]]
  .filter(([key])=>show(key)).map(([,name,value])=>`<span>${ui(name)}<b>${value}</b></span>`).join('');
 const ratio=Math.min(100,Math.max(0,x.remaining)*100/Math.max(1,focus.initial));
 return uiTemplate`<div class="duo"><div class="index-list">${rows}</div>
 <article class="inspector" id="stockInspector" style="--position:${items.indexOf(focus)*2+1}">
 <div class="inspector-top">${art(focus)}<div>${tag(focus)}<h3>${label(focus)}</h3>${show('price')?`<b>${money(focus.price)}</b>`:''}</div></div>
 <div class="numbers">${stats}<span>合計可售<b class="stock-count">${x.available}</b></span></div>
 ${show('current')&&show('initial')?`<div class="meter ${stockState(focus,x.remaining)}"><i style="width:${ratio}%"></i></div>`:''}
 ${show('sellDisplay')?uiTemplate`<div class="switch-line">販售展示品 ${displaySwitch(focus,false,x.remaining)}</div>`:''}
 <div class="ops-row"><button data-adjust="${id}">調整庫存</button><button data-action="edit" data-id="${id}">編輯</button><button data-op="stock" data-id="${id}">${saleLabel(focus)} ▾</button></div>
 </article></div>`;
}
function inventoryHTML(){if(inventoryCategory&&!db.categories.includes(inventoryCategory))changeInventoryCategory('');
 const levels=stockSnapshot(db),all=filteredInventory(levels);
 inventorySelection=new Set([...inventorySelection].filter(id=>all.some(p=>p.id===id)));
 return uiTemplate`<section class="view inventory-view"><div class="stats"><div class="stat"><span class="sub">商品總數</span><strong>${all.length}<small class="sub"> 件</small></strong></div><div class="stat"><span class="sub">一般剩餘</span><strong>${all.reduce((s,p)=>s+Math.max(0,levels.get(p.id).remaining),0)}</strong></div><div class="stat"><span class="sub">合計可售</span><strong id="availableTotal">${all.reduce((s,p)=>s+levels.get(p.id).available,0)}</strong></div><div class="stat warn"><span class="sub">低庫存與售罄</span><strong id="stockWarnings">${warningCount(all,levels)}</strong></div></div>
 <div class="filters"><input type="search" id="inventorySearch" placeholder="搜尋商品名稱、編號" value="${esc(inventoryQuery)}">${inventoryFilterHTML("inventoryCategory")}${stockTools()}</div><details class="stock-options"><summary>顯示欄位與庫存說明</summary><p>一般庫存不含展示品。另有一件展示品可售時，請開啟販售展示品。展示品已售時，一般剩餘以 0 計。</p><div class="columns">${Object.entries(cols).map(([k,v])=>`<label><input type="checkbox" data-col="${k}" ${visible.includes(k)?'checked':''}>${ui(v)}</label>`).join('')}</div></details>
 <div class="picks"><label><input type="checkbox" id="inventorySelectAll" ${all.length&&inventorySelection.size===all.length?'checked':''} ${all.length?'':'disabled'}> 全選商品</label>
 ${inventorySelection.size?inventoryBulkHTML():ui('勾選商品即可批量管理')}</div>
 ${stockBrowser(sortProductItems(all),levels)}<details class="danger-zone"><summary>全店操作 · ${db.products.length} 件商品</summary><p>不受勾選或篩選影響</p><button data-action="zeroInventory" class="danger" ${db.products.length?"":"disabled"}>所有商品庫存歸零</button></details></section>`}

// Changing the allowance never rewrites completed transactions.
function bindInventoryControls(){
 if($('#stockFilter')){
  $('#stockFilter').onchange=e=>{
   stockFilter=e.target.value;inventorySelection.clear();render();$('#stockFilter').focus();
  };
  $('#lowLimit').onchange=e=>{
   if(!e.target.value||!e.target.validity.valid){e.target.value=lowLimit;return}
   lowLimit=Number(e.target.value);
   if(!previewMode)try{localStorage.setItem('little-booth-low',String(lowLimit))}catch{toast(ui('無法儲存偏好'))}
   render();$('#lowLimit').focus();
  };
 }
 document.querySelectorAll('[data-focus-item]').forEach(button=>button.onclick=()=>{
  const top=button.getBoundingClientRect().top;
  stockFocus=button.dataset.focusItem;
  render();
  const current=$('[data-focus-item][aria-pressed=true]');
  current.focus({preventScroll:true});
  const view=$('.inventory-view');
  if(view.scrollHeight>view.clientHeight)view.scrollTop+=current.getBoundingClientRect().top-top;
  else window.scrollBy(0,current.getBoundingClientRect().top-top);
 });
 if($('#inventorySearch'))$('#inventorySearch').oninput=e=>{inventoryQuery=e.target.value;inventorySelection.clear();const pos=e.target.selectionStart;render();$('#inventorySearch').focus();$('#inventorySearch').setSelectionRange(pos,pos)};
 if($('#adjustSelected'))$('#adjustSelected').onclick=()=>adjustSelectedStock();
 document.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>adjustSelectedStock(b.dataset.adjust));
 if($('#moveSelected'))$('#moveSelected').onclick=()=>{managedSource='';managedQuery='';managedProductSelection=new Set(inventorySelection);requestPageChange('categories');$('#managedSource')?.scrollIntoView()};
 const filter=$('#inventoryCategory');if(filter)filter.onchange=()=>{changeInventoryCategory(filter.value);render()};
 const selectAll=$('#inventorySelectAll');if(selectAll)selectAll.onchange=()=>{inventorySelection=new Set(selectAll.checked?filteredInventory().map(p=>p.id):[]);render()};
 document.querySelectorAll('[data-inventory-select]').forEach(input=>input.onchange=()=>{if(input.checked)inventorySelection.add(input.dataset.inventorySelect);else inventorySelection.delete(input.dataset.inventorySelect);render()});

 document.querySelectorAll('[data-display]').forEach(input=>{
  bindDisplaySlide(input);
  input.onchange=()=>{
   const next=structuredClone(db);
   const p=next.products.find(item=>item.id===input.dataset.display);
   if(!p)return;
   p.sellDisplay=input.checked;
   if(!persist(next)){
    input.checked=sellsDisplay(db.products.find(item=>item.id===p.id));
    return;
   }
   const limit=availableStock(db,p);
   if((manualCart[p.id]||0)>limit){
    if(limit)manualCart[p.id]=limit;else delete manualCart[p.id];
   }
   updateInventoryDisplay(input,p);
   toast(p.sellDisplay?ui('已允許販售 1 件展示品'):ui('已停用展示品販售，購物袋已依庫存更新'));
  };
 });
}
function inventoryBulkHTML(){return uiTemplate`<div class="actions inventory-bulk"><button id="adjustSelected" ${inventorySelection.size?"":"disabled"}>調整庫存</button><button id="moveSelected" ${inventorySelection.size?"":"disabled"}>調整分類</button><button class="danger" data-action="manageProducts" ${inventorySelection.size?"":"disabled"}>刪除所選商品</button><button data-action="displayToggle" ${inventorySelection.size?'':'disabled'}>${bulkDisplayText()}</button><button data-action="inventoryCsv" ${inventorySelection.size&&visible.length?'':'disabled'}>匯出所選 CSV</button><span class="sub">已選取 ${inventorySelection.size} 件商品</span></div>`}
function trimInventoryCart(){for(const id of Object.keys(manualCart)){const p=db.products.find(p=>p.id===id),limit=p?availableStock(db,p):0;if(manualCart[id]>limit){if(limit)manualCart[id]=limit;else delete manualCart[id]}}}
function confirmZeroInventory(){if(!db.products.length)return;confirmDialog(ui('所有商品庫存歸零？')+' ('+db.products.length+')',ui('將所有商品的目前庫存調整為 0，保留交易紀錄。未售出的展示品開啟時仍可販售 1 件；刪除舊交易仍會返還庫存。'),()=>{if(persist(zeroInventory(db))){trimInventoryCart();render();toast(ui('所有商品目前庫存已歸零'))}})}
function setSelectedDisplay(enabled){if(!inventorySelection.size)return;const ids=[...inventorySelection];confirmDialog(ui(enabled?'開啟所選商品展示品販售？':'關閉所選商品展示品販售？'),uiTemplate`將更新 ${ids.length} 件商品，購物袋數量會依新上限調整。`,()=>{if(persist(bulkDisplaySetting(db,ids,enabled))){trimInventoryCart();render();toast(ui('展示品販售設定已更新'))}})}
function productManager(){if(!inventorySelection.size)return;const ids=[...inventorySelection],blocked=db.products.filter(p=>inventorySelection.has(p.id)&&productDeletionReason(db,p.id));if(blocked.length)return toast(ui('所選商品仍有交易，尚未刪除任何商品'));
 confirmDialog(ui('刪除所選商品？'),uiTemplate`將永久刪除 ${ids.length} 件商品及其庫存資料，並清理優惠綁定與失效活動。建議先匯出備份。`,()=>{try{const next=deleteSelectedProducts(db,ids);if(persist(next)){inventorySelection.clear();trimInventoryCart();render();toast(ui('所選商品已刪除'))}}catch(e){toast(ui(e.message))}})}
function exportInventoryCsv(){if(!inventorySelection.size||!visible.length)return;const labels=Object.fromEntries(Object.entries(cols).map(([k,v])=>[k,ui(v)])),csv=inventoryCsv(db,[...inventorySelection],Object.keys(cols).filter(k=>visible.includes(k)),labels,ui('開啟'),ui('關閉'));
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='inventory-'+new Date().toISOString().slice(0,10)+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function adjustSelectedStock(id){
 const selected=sortProductItems(filteredInventory().filter(p=>id?p.id===id:inventorySelection.has(p.id)));
 if(!selected.length)return;
 openModal(uiTemplate`<h2>調整庫存 · ${selected.length}</h2>
 <form id="stockAdjustment">${selected.map(p=>uiTemplate`<label class="field">${esc(p.sku)} · ${esc(p.name)}　一般剩餘
 <input type="number" required step="1" min="0" value="${Math.max(0,stock(db,p))}"><small class="sub"></small></label>`).join('')}
 <div class="formactions"><button type="button" id="cancelStock">取消</button><button class="primary">儲存</button></div></form>`);
 $('#stockAdjustment').querySelectorAll('input').forEach((input,i)=>{
  const p=selected[i];
  input.oninput=()=>{input.nextElementSibling.textContent=stockHint(p,input.valueAsNumber,stock(db,p)<0)};
  input.oninput();
 });
 $('#cancelStock').onclick=closeModal;
 $('#stockAdjustment').onsubmit=e=>{
  e.preventDefault();
  const next=structuredClone(db);
  const inputs=e.target.querySelectorAll('input');
  for(const [index,p] of selected.entries()){
   const qty=inputs[index].valueAsNumber;
   if(qty===Math.max(0,stock(db,p)))continue;
   const initial=qty+sold(db,p.id);
   if(!Number.isSafeInteger(initial)||initial<0)return toast(ui('請填寫正確庫存'));
   const item=next.products.find(item=>item.id===p.id);item.initial=initial;if(stock(db,p)<0)item.sellDisplay=false;
  }
  if(persist(next)){closeModal();trimInventoryCart();render()}
 };
}

function stockHint(p,qty,used){
 const extra=!used&&sellsDisplay(p);
 return ui('一般庫存不含展示品')+' · '+ui(used?'展示品已售':extra?'展示品可售 1':'展示品不販售')+' · '+ui('合計可售')+' '+(Math.max(0,qty||0)+Number(extra));
}

function saleLabel(p){return ui(p.saleState==='paused'?'暫停販售':p.saleState==='archived'?'已封存':'販售中')}
