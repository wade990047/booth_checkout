let inventoryQuery='',inventorySelection=new Set(),inventoryCategory='';
function filteredInventory(){return db.products.filter(p=>(!inventoryCategory||inCategory(p,inventoryCategory))&&(p.name+" "+p.sku).toLowerCase().includes(inventoryQuery.trim().toLowerCase()))}
function inventoryFilterHTML(id){return uiTemplate`<label class="inventory-filter">顯示分類<select id="${id}"><option value="">所有分類</option>${db.categories.map(c=>`<option value="${esc(c)}" ${inventoryCategory===c?'selected':''}>${esc(c)}</option>`).join('')}</select></label>`}
function changeInventoryCategory(value){inventoryCategory=value;inventorySelection.clear()}
function selectedDisplayOn(){return inventorySelection.size>0&&db.products.filter(p=>inventorySelection.has(p.id)).every(sellsDisplay)}

// pages/inventory/inventory.js

function inventoryHTML(){if(inventoryCategory&&!db.categories.includes(inventoryCategory))changeInventoryCategory('');const all=filteredInventory();inventorySelection=new Set([...inventorySelection].filter(id=>all.some(p=>p.id===id)));return uiTemplate`<section class="view inventory-view"><div class="stats"><div class="stat"><span class="sub">商品總數</span><strong>${all.length}<small class="sub"> 件</small></strong></div><div class="stat"><span class="sub">一般剩餘</span><strong>${all.reduce((s,p)=>s+Math.max(0,stock(db,p)),0)}</strong></div><div class="stat"><span class="sub">合計可售</span><strong>${all.reduce((s,p)=>s+availableStock(db,p),0)}</strong></div></div><div class="filters"><input type="search" id="inventorySearch" placeholder="搜尋商品名稱、編號" value="${esc(inventoryQuery)}">${inventoryFilterHTML("inventoryCategory")}</div>${inventorySelection.size?inventoryBulkHTML():""}<details class="stock-options"><summary>顯示欄位與庫存說明</summary><p>一般庫存不含展示品。另有一件展示品可售時，請開啟販售展示品。展示品已售時，一般剩餘以 0 計。</p><div class="columns">${Object.entries(cols).map(([k,v])=>`<label><input type="checkbox" data-col="${k}" ${visible.includes(k)?'checked':''}>${ui(v)}</label>`).join('')}</div></details><div class="tablewrap stock-list"><table><thead><tr><th aria-label="全選商品"><input type="checkbox" id="inventorySelectAll" aria-label="全選商品" ${all.length&&inventorySelection.size===all.length?'checked':''} ${!all.length?'disabled':''}></th>${Object.entries(cols).filter(([k])=>visible.includes(k)).map(([k,v])=>`<th>${ui(k==="current"?"一般剩餘":v)}</th>`).join('')}<th>合計可售</th><th>管理</th></tr></thead><tbody>${sortProductItems(all).map(p=>uiTemplate`<tr><td><input type="checkbox" data-inventory-select="${p.id}" aria-label="選取 ${esc(p.name)}" ${inventorySelection.has(p.id)?'checked':''}></td>${Object.keys(cols).filter(k=>visible.includes(k)).map(k=>`<td class="stock-${k}" data-label="${ui(k==='current'?'一般剩餘':cols[k])}">${k==='sellDisplay'?uiTemplate`<input type="checkbox" data-display="${p.id}" aria-label="${esc(p.name)}：販售展示品" ${sellsDisplay(p)?'checked':''}> ${displayState(p)}`:k==='current'?Math.max(0,stock(db,p)):k==='sold'?sold(db,p.id):k==='price'?money(p.price):k==='category'?esc(productCategories(p).join('、')||ui('無分類')):esc(p[k])}</td>`).join('')}<td class="stock-total" data-label="合計可售">${availableStock(db,p)}</td><td class="stock-buttons"><button class="stock-details" aria-expanded="false">明細</button><button data-adjust="${p.id}">調整</button><button class="icon" data-action="edit" data-id="${p.id}">編輯</button></td></tr>`).join('')}</tbody></table>${!all.length?ui('<div class="empty">新增商品後，庫存資料會自動出現在這裡。</div>'):''}</div><details class="danger-zone"><summary>全店操作 · ${db.products.length} 件商品</summary><p>不受勾選或篩選影響</p><button data-action="zeroInventory" class="danger" ${db.products.length?"":"disabled"}>所有商品庫存歸零</button></details></section>`}

// Changing the allowance never rewrites completed transactions.
function bindInventoryControls(){
 document.querySelectorAll('.stock-details').forEach(b=>b.onclick=()=>{
  const expanded=b.closest('tr').classList.toggle('expanded');
  b.setAttribute('aria-expanded',String(expanded));b.textContent=ui(expanded?'收合':'明細');
 });
 if($('#inventorySearch'))$('#inventorySearch').oninput=e=>{inventoryQuery=e.target.value;inventorySelection.clear();const pos=e.target.selectionStart;render();$('#inventorySearch').focus();$('#inventorySearch').setSelectionRange(pos,pos)};
 if($('#adjustSelected'))$('#adjustSelected').onclick=()=>adjustSelectedStock();
 document.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>adjustSelectedStock(b.dataset.adjust));
 if($('#moveSelected'))$('#moveSelected').onclick=()=>{managedSource='';managedQuery='';managedProductSelection=new Set(inventorySelection);requestPageChange('categories');$('#managedSource')?.scrollIntoView()};
 const filter=$('#inventoryCategory');if(filter)filter.onchange=()=>{changeInventoryCategory(filter.value);render()};
 const selectAll=$('#inventorySelectAll');if(selectAll)selectAll.onchange=()=>{inventorySelection=new Set(selectAll.checked?filteredInventory().map(p=>p.id):[]);render()};
 document.querySelectorAll('[data-inventory-select]').forEach(input=>input.onchange=()=>{if(input.checked)inventorySelection.add(input.dataset.inventorySelect);else inventorySelection.delete(input.dataset.inventorySelect);render()});

 document.querySelectorAll('[data-display]').forEach(input=>input.onchange=()=>{
  const next=structuredClone(db),p=next.products.find(p=>p.id===input.dataset.display);if(!p)return;
  p.sellDisplay=input.checked;
  if(persist(next)){
   const limit=availableStock(db,p);
   if((manualCart[p.id]||0)>limit){if(limit)manualCart[p.id]=limit;else delete manualCart[p.id]}
   render();toast(p.sellDisplay?ui('已允許販售 1 件展示品'):ui('已停用展示品販售，購物袋已依庫存更新'));
  }else input.checked=sellsDisplay(db.products.find(x=>x.id===p.id));
 });
}
function inventoryBulkHTML(){return uiTemplate`<div class="actions inventory-bulk"><button id="adjustSelected" ${inventorySelection.size?"":"disabled"}>調整庫存</button><button id="moveSelected" ${inventorySelection.size?"":"disabled"}>調整分類</button><button class="danger" data-action="manageProducts" ${inventorySelection.size?"":"disabled"}>刪除所選商品</button><button data-action="displayToggle" ${inventorySelection.size?'':'disabled'}>${selectedDisplayOn()?ui("所選商品：關閉展示品"):ui("所選商品：開啟展示品")}</button><button data-action="inventoryCsv" ${inventorySelection.size&&visible.length?'':'disabled'}>匯出所選 CSV</button><span class="sub">已選取 ${inventorySelection.size} 件商品</span></div>`}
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

function displayState(p){
 return ui(stock(db,p)<0?'展示品已售':sellsDisplay(p)?'展示品可售 1':'展示品不販售');
}
function stockHint(p,qty,used){
 const extra=!used&&sellsDisplay(p);
 return ui('一般庫存不含展示品')+' · '+ui(used?'展示品已售':extra?'展示品可售 1':'展示品不販售')+' · '+ui('合計可售')+' '+(Math.max(0,qty||0)+Number(extra));
}
