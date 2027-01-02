// shared/js/shell.js

function render(scope){
 if(scope==='counter'&&page==='shop'&&$('.catalog'))return refreshCounter();
 const scroll=$('.catalog .tabs')?.scrollLeft||0;const bagScroll=$('.cartitems')?.scrollTop||0;if(Object.keys(manualCart).length)lastSale=null;if(page!=='design')designDraft=null;refreshGiftCart();const totals=priceCart(db,cart,code,manualCart),count=totals.items.reduce((s,i)=>s+i.qty,0);$('#app').innerHTML=uiTemplate`<div class="layout"><aside class="sidebar"><div class="brand"><div class="brandmark">▧</div><div><strong>小攤日常</strong><div class="eyebrow">LITTLE BOOTH</div>${previewMode?'':'<div class="event-mobile-name">'+esc(eventName(selectedEvent(eventBook)))+'</div>'}</div></div><nav class="nav">${mainNavigation()}</nav><div class="sidefoot">${previewMode?ui("試用資料僅暫存於此頁") : ui('<span class="statusdot">●</span> 資料儲存在此瀏覽器')}<br><span id="customFooter">讓每一次出攤，都井然有序。</span><br><button data-action="export">匯出備份</button></div></aside><main class="workspace"><header class="topbar"><div><h1>${{events:ui('活動歷程'),shop:ui('今天，也好好開攤。'),inventory:ui('庫存總覽'),categories:ui('分類管理'),history:ui('每一筆，都是小小收穫。')}[page]}</h1><div class="sub">${previewMode?'':esc(eventName(selectedEvent(eventBook)))+'　·　'}${new Intl.DateTimeFormat(currentLocale(),{timeZone:'Asia/Taipei',year:'numeric',month:'long',day:'numeric',weekday:'long'}).format(new Date())}　／　${{shop:ui('把喜歡的小物，帶回日常。'),inventory:ui('掌握商品數量，安心迎接下一位客人。'),categories:ui('管理分類與商品歸屬。'),events:ui('預覽報表'),history:ui('記錄每一份喜歡。'),revenue:ui('掌握營收、折扣與成本。'),promotions:ui('管理優惠碼、商品組合與分類滿額贈。'),design:ui('自訂你的攤位風格，讓每個細節都剛剛好。')}[page]}</div></div><div class="actions">${headerTools(totals,count)}</div></header>${sectionTabs()}<div class="mainbody">${page==='events'?eventsHTML():page==='shop'?shopHTML():page==='inventory'?inventoryHTML():page==='categories'?categoriesHTML():page==='revenue'?revenueHTML():page==='design'?settingsScreen():page==='promotions'?promotionsHTML(section==='codes'):section==='overview'?salesOverviewHTML():historyHTML()}${page==='shop'&&!collapsed?cartHTML(totals,count):''}</div></main></div>`;
 disableInputHistory($('#app'));document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>requestPageChange(b.dataset.page,undefined,true));document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action,b.dataset.id));document.querySelectorAll('[data-category]').forEach(b=>b.onclick=()=>selectShopCategory(b.dataset.category));document.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>change(b.dataset.add,1));document.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>change(b.dataset.minus,-1));document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{delete manualCart[b.dataset.remove];declinedGifts.add(b.dataset.remove);refreshCounter()});if($('#search'))$('#search').oninput=e=>{query=e.target.value;filterCounter()};document.querySelectorAll('[data-col]').forEach(b=>b.onchange=()=>{visible=b.checked?[...visible,b.dataset.col]:visible.filter(x=>x!==b.dataset.col);render()});if($('#couponInput'))$('#couponInput').onkeydown=e=>{if(e.key==='Enter')applyCoupon()};bindQuantityInputs();bindInventoryControls();bindCategories();bindRevenue();applyDesign();bindDesign();bindWorkspace();bindEvents();bindStudio();if($('.catalog .tabs'))$('.catalog .tabs').scrollLeft=scroll;if($('.cartitems'))$('.cartitems').scrollTop=bagScroll;}

function action(a,id){if(a==='editTxNote')editTransactionNote(id);if(a==='zeroInventory')confirmZeroInventory();if(a==='manageProducts')productManager();if(a==='displayToggle')setSelectedDisplay(!selectedDisplayOn());if(a==='inventoryCsv')exportInventoryCsv();if(a==='deleteAllTx')confirmDeleteAllTransactions();if(a==='categories')requestPageChange('categories');if(a==='newPromotion')promotionForm();if(a==='editPromotion')promotionForm(id);if(a==='deletePromotion')confirmDialog(ui('刪除優惠活動？'),ui('不影響已完成的交易紀錄。'),()=>{const next=structuredClone(db);removePromotion(next,id);if(persist(next))render()});if(a==='new')productForm();if(a==='edit')productForm(id);if(a==='toggle')toggleCheckout();if(a==='demo')demo();if(a==='apply')applyCoupon();if(a==='clearBag')confirmDialog(ui('清空購物袋？'),ui('商品、優惠碼和訂單備註將一起移除。'),()=>{resetCart();render()});if(a==='removeCode'){code='';render()}if(a==='coupons'||a==='newCode')couponForm();if(a==='editCode')couponForm(Number(id));if(a==='deleteCode')deleteCode(Number(id));if(a==='export')exportData();if(a==='exportGzip')exportData(true);if(a==='import')importData();if(a==='deleteTx')confirmDialog(ui('刪除這筆交易？'),ui('此交易的所有商品數量將返還庫存，交易紀錄將永久刪除。'),()=>{const next=structuredClone(db);next.transactions=next.transactions.filter(t=>t.id!==id);if(persist(next)){render();toast(ui('交易已刪除，庫存已返還'))}});if(a==='checkout'){if(reviewCart)return toast(ui('請先確認變更'));refreshGiftCart();const t=priceCart(db,cart,code,manualCart);if(!t.items.length)return;if(t.items.some(i=>i.qty>availableStock(db,db.products.find(p=>p.id===i.id))))return toast(ui('庫存已變動，請調整數量'));const next=structuredClone(db);next.transactions.push({...t,note:orderNote,id:uid(),number:nextNumber(db),date:new Date().toISOString()});if(!persist(next,'checkout')){const failure=$('#checkoutFailure');if(failure)failure.textContent=ui('結帳未儲存，購物袋已保留。請檢查儲存空間或其他分頁。');return}resetCart();code='';lastSale=next.transactions.at(-1);if(typeof window!=='undefined'&&window.innerWidth<=800)collapsed=true;render()}}

function hasUnsavedPageChanges(){
 if(page==='revenue')return costDrafts.size>0;
 if(page==='design'&&$('#designForm'))return JSON.stringify(readDesignForm())!==JSON.stringify(designSettings(sharedDesign()));
 if(page==='categories'){captureCategoryDrafts();return categoryDrafts.size>0||categoryCreateDraft!==null}
 return false;
}
// render() also runs during typing and checkout. Only animate a completed navigation.
function workspaceMotionAllowed(){
 return typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches;
}
// Use coordinates relative to the control group so scrolling to a new view
// never causes the highlight to fly across the viewport.
function selectionOrigin(selector){
 if(!workspaceMotionAllowed())return null;
 const button=$(selector);
 if(!button)return null;
 const box=button.parentElement.getBoundingClientRect();
 const rect=(button.querySelector('.selection-glide')||button).getBoundingClientRect();
 return {selector,x:rect.left-box.left,y:rect.top-box.top,width:rect.width,height:rect.height};
}
function slideSelection(from){
 if(!from)return 1;
 const button=$(from.selector);
 if(!button?.animate)return 1;
 const box=button.parentElement.getBoundingClientRect(),rect=button.getBoundingClientRect();
 const x=from.x-(rect.left-box.left),y=from.y-(rect.top-box.top);
 if(!rect.width||!rect.height||(!x&&!y))return 1;
 const style=getComputedStyle(button);
 const glide=document.createElement('i');
 glide.className='selection-glide';
 glide.setAttribute('aria-hidden','true');
 Object.assign(glide.style,{background:style.backgroundColor,border:style.border,boxShadow:style.boxShadow,
  inset:'-'+style.borderTopWidth});
 button.classList.add('selection-moving');
 button.append(glide);
 const animation=glide.animate([
  {transform:`translate(${x}px,${y}px) scale(${from.width/rect.width},${from.height/rect.height})`},
  {transform:'none'}
 ],{duration:280,easing:'cubic-bezier(.25,.1,.25,1)'});
 animation.onfinish=animation.oncancel=()=>{glide.remove();button.classList.remove('selection-moving')};
 return (Math.abs(y)>Math.abs(x)?y:x)>0?-1:1;
}
function slidePanel(element,axis='X',distance=12,duration=240){
 if(!element?.animate||!workspaceMotionAllowed())return;
 element.animate([{transform:`translate${axis}(${distance}px)`},{transform:'none'}],
  {duration,easing:'cubic-bezier(.22,.65,.3,1)'});
}
function animateWorkspaceChange(kind,direction=1){
 if(!workspaceMotionAllowed())return;
 const content=$(page==='shop'?'.catalog > .grid:not(:empty), .catalog > .empty':'.mainbody > .view');
 const vertical=kind==='page'&&window.innerWidth>800;
 slidePanel(content,vertical?'Y':'X',direction*(vertical?18:10),kind==='page'?300:240);
}
function toggleCheckout(){
 collapsed=!collapsed;
 render();
 if(collapsed)slidePanel($('.catalog > .grid, .catalog > .empty'),'X',-10);
 else slidePanel($('.checkout'),'X',32);
}
// The toolbar is rebuilt on render. Capture the live position, even mid-slide.
function slideShopCategory(from){
 const tabs=$('.catalog .tabs'),active=tabs?.querySelector('button.active');
 if(!active)return;
 const bounds=tabs.getBoundingClientRect();
 const target=active.getBoundingClientRect();
 const delta=target.left<bounds.left?target.left-bounds.left-4:
  target.right>bounds.right?target.right-bounds.right+4:0;
 if(delta)tabs.scrollLeft+=delta;
 if(!from||!tabs.animate||getComputedStyle(tabs).position!=='relative')return;
 const end=active.getBoundingClientRect();
 const dx=from.left-end.left,dy=from.top-end.top;
 if(!dx&&!dy)return;
 // Keep labels stationary and readable on both sides of the moving background.
 const pill=document.createElement('span'),labels=document.createElement('span');
 pill.className='category-slide';
 pill.setAttribute('aria-hidden','true');
 pill.inert=true;
 pill.append(labels);
 for(const button of tabs.querySelectorAll('[data-category]')){
  const rect=button.getBoundingClientRect();
  if(rect.right<Math.min(from.left,end.left)||rect.left>Math.max(from.right,end.right))continue;
  const copy=button.cloneNode(true);
  copy.removeAttribute('data-category');
  copy.classList.remove('active');
  copy.tabIndex=-1;
  Object.assign(copy.style,{left:rect.left-end.left+'px',top:rect.top-end.top+'px',width:rect.width+'px',height:rect.height+'px'});
  labels.append(copy);
 }
 Object.assign(pill.style,{left:end.left-bounds.left+tabs.scrollLeft-tabs.clientLeft+'px',top:end.top-bounds.top-tabs.clientTop+'px',width:end.width+'px',height:end.height+'px'});
 tabs.append(pill);
 const timing={duration:300,easing:'cubic-bezier(.25,.1,.25,1)'};
 const move=pill.animate([
  {transform:`translate(${dx}px,${dy}px)`,width:from.width+'px',height:from.height+'px'},
  {transform:'translate(0,0)',width:end.width+'px',height:end.height+'px'}
 ],timing);
 labels.animate([{transform:`translate(${-dx}px,${-dy}px)`},{transform:'translate(0,0)'}],timing);
 move.onfinish=move.oncancel=()=>pill.remove();
}
function selectShopCategory(next){
 const changed=category!==next;
 const restoreFocus=typeof document!=='undefined'&&document.activeElement?.matches('[data-category]:focus-visible');
 const from=changed&&workspaceMotionAllowed()?
  ($('.catalog .category-slide')||$('.catalog .tabs button.active'))?.getBoundingClientRect():null;
 category=next;
 render();
 window.scrollTo(0,0);
 if(changed){
  slideShopCategory(from);
  animateWorkspaceChange('category');
 }
 if(restoreFocus)$('.catalog .tabs button.active')?.focus({preventScroll:true});
}
function bounceSidebarButton(){
 const button=$('.sidebar .nav button.active');
 if(!button?.animate||!workspaceMotionAllowed())return;
 button.getAnimations().filter(a=>a.id==='sidebar-press').forEach(a=>a.cancel());
 button.animate([
  {transform:'scale(.955)',offset:0,easing:'cubic-bezier(.18,.65,.3,1)'},
  {transform:'scale(1.025)',offset:.48,easing:'ease-in-out'},
  {transform:'scale(.994)',offset:.79,easing:'ease-out'},
  {transform:'scale(1)'}
 ],{duration:255,id:'sidebar-press'});
}
function requestPageChange(target,sub=target==='history'?'overview':'',fromMenu=false){
 const sidebar=fromMenu&&window.innerWidth>800;
 if(target===page&&sub===section){
  if(sidebar)bounceSidebarButton();
  return;
 }
 const leave=()=>{
  const previousGroup=groupKey();
  const nav=sidebar?null:selectionOrigin('.nav button.active');
  const scrollTop=sidebar?$('.sidebar').scrollTop:0;
  const tab=selectionOrigin('.subnav button[aria-pressed=true]');
  categoryDrafts.clear();categoryCreateDraft=null;designDraft=null;
  if(page==='revenue')costDrafts.clear();
  if(target==='events') {previewEventId=null;eventFilter=null}
  if(target==='history'&&sub==='overview')salesView.chart='ring';
  section=sub;page=target;
  if(typeof window!=='undefined')window.scrollTo(0,0);
  if(target==='shop'&&reviewCart)collapsed=false;
  render();
  if(typeof syncOtherTab==='function')syncOtherTab();
  if(sidebar){
   $('.sidebar').scrollTop=scrollTop;
   $('.sidebar .nav button.active')?.focus({preventScroll:true});
   bounceSidebarButton();
   return;
  }
  const sameGroup=previousGroup===groupKey();
  animateWorkspaceChange(sameGroup?'section':'page',slideSelection(sameGroup?tab:nav));
 };
 if(!hasUnsavedPageChanges()){leave();return}
 openModal(uiTemplate`<h2>尚未儲存的變更</h2><p>離開此頁面前，要儲存目前的修改嗎？</p><p id="leaveSaveError" class="sub" role="status"></p><div class="formactions"><button id="leaveStay">繼續編輯</button><button id="leaveDiscard">不儲存並離開</button><button id="leaveSave" class="primary">儲存並離開</button></div>`);
 $('#leaveStay').onclick=closeModal;
 $('#leaveDiscard').onclick=()=>{closeModal();leave()};
 $('#leaveSave').onclick=()=>{let saved=false;if(page==='revenue')saved=saveCosts();else if(page==='categories')saved=saveCategoryDrafts();else saved=saveSharedDesign(readDesignForm());if(saved){closeModal();leave()}else $('#leaveSaveError').textContent=ui('尚未儲存，請修正資料後再試。')};
}

let section='',orderNote='',reviewCart=false,lastSale=null;
const groups={shop:'現場結帳',inventory:'商品與庫存',promotions:'優惠管理',history:'交易與報表',events:'活動歷程',design:'設定'};
function groupKey(){return ({categories:'inventory',revenue:'history'})[page]||page}
function groupLabel(key,d){
 const name=d[key+'Name'];
 return groups[key]&&name===ui(designDefaults[key+'Name'],d.language)?ui(groups[key],d.language):name;
}
function mainNavigation(){
 const paths=['M3 9h18l-2-6H5L3 9v2a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0V9M5 14v7h14v-7M10 21v-5h4v5','M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5M12 12v10M8 5l9 5','M3 3h9l10 10-9 9L3 12zM8 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2','M3 3v18h18M8 15v-4m5 4V5m5 10V8','M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2','M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z'];
 return Object.keys(groups).map((key,i)=>`<button data-page="${key}" ${key===groupKey()?'class="active" aria-current="page"':''}><span><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${paths[i]}"/></svg></span>${ui(groups[key])}</button>`).join('');
}
function headerTools(t,n){
 let tools='';
 if(page==='shop'||page==='inventory')tools=uiTemplate`<button class="primary" data-action="new">＋ 新增商品</button>`;
 if(page==='shop')tools=uiTemplate`<div class="shop-create">${tools}</div><details class="mobile-create"><summary aria-label="更多操作">⋯</summary>${tools}</details>`;
 if(page==='shop'&&collapsed)tools+=uiTemplate`<button class="bagbar" data-action="toggle">${reviewCart?ui('待核對'):ui('購物袋')} · ${n} 件　應收金額 ${money(t.total)}</button>`;
 if(page==='promotions')tools=section==='codes'?uiTemplate`<button class="primary" data-action="newCode">新增優惠碼</button>`:uiTemplate`<button class="primary" data-action="newPromotion">＋ 新增優惠活動</button>`;


 if(previewMode)tools=uiTemplate`<button id="exitTrial">試用中 · 結束試用</button>`+tools;
 return tools;
}
function sectionTabs(){
 const tabs={inventory:[['inventory','商品清單'],['categories','分類管理']],history:[['overview','交易概覽'],['history','交易紀錄'],['revenue','商品營收']],promotions:[['promotions','自動優惠'],['codes','優惠碼']],design:[['design','基本設定'],['look','外觀設計'],['labels','圖示與文字'],['backup','資料與備份'],['help','使用說明']]}[groupKey()];
 const notice=reviewCart&&page!=='shop'?ui('<div class="notice" role="status">這筆訂單已變更 · 請回現場結帳核對</div>'):'';
 if(!tabs)return notice;
 return notice+'<div class="subnav">'+tabs.map(([key,title])=>`<button data-section="${key}" aria-pressed="${(section||page)===key}">${ui(title)}</button>`).join('')+'</div>';
}
function settingsScreen(){
 if(section==='backup')return backupStatus();
 if(section==='help')return '<section class="view"><div class="practice-guide"></div></section>';
 return designHTML();
}
function bindWorkspace(){
 const selectedTab=$('.subnav [aria-pressed=true]');
 if(selectedTab&&page==='design'){
  const bar=selectedTab.parentElement;
  if(bar.scrollWidth>bar.clientWidth)bar.scrollLeft=selectedTab.offsetLeft-bar.offsetLeft-12;
 }
 if($('.practice-guide'))bindPracticeGuide();
 if($('.backup-view'))bindBackupDrop();
 // Listen on the old control after its change handler rebuilds the results.
 for(const [id,results] of Object.entries({
  inventoryCategory:'.inventory-view .duo',managedSource:'#managedProductsForm',
  revenueCategory:'.revenue-list',eventMetric:'#eventChart'
 })){
  $('#'+id)?.addEventListener('change',()=>slidePanel($(results)));
 }
 document.querySelectorAll('[data-section]').forEach(b=>b.onclick=()=>{
  const key=b.dataset.section;
  if(page==='design'&&['design','look','labels'].includes(key)&&$('#designForm')){section=key==='design'?'':key;studioPanel();return}
  if(key==='history'||key==='overview')requestPageChange('history',key==='history'?'':'overview');
  else if(['codes','backup','help','look','labels'].includes(key))requestPageChange(page,key);
  else requestPageChange(key);
 });
 if(previewMode&&$('.sectionline'))$('.sectionline').lastElementChild.textContent=ui('試用優惠碼 BOOTH10');
 if($('#exitTrial'))$('#exitTrial').onclick=()=>location.replace(location.pathname);
 bindBagTools();
 if($('.deals'))bindPromotionBoard();
 if($('#testOffers'))$('#testOffers').onclick=offerSimulator;
 if(page==='history'&&section!=='overview')bindReceipts();
 if($('#clearQuery'))$('#clearQuery').onclick=()=>{query='';selectShopCategory('所有')};
 if($('#lastSale'))$('#lastSale').onclick=()=>{orderSearch='#'+String(lastSale.number).padStart(4,'0');fromDay=toDay='';requestPageChange('history','');window.scrollTo(0,0)};

 if(page==='history'||page==='revenue')bindPeriod();
 if(page==='history'&&section==='overview')bindSalesOverview();
 const d=designSettings();
 for(const key of ['categories','revenue']){
  const button=document.querySelector('[data-section="'+key+'"]');
  if(button&&d[key+'Name']!==ui(designDefaults[key+'Name']))button.textContent=d[key+'Name'];
 }
}
