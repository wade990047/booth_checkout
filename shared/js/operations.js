function orderDialog(title,info,label,submit,save){
 openModal(`<form class="ops" id="opForm"><h2>${ui(title)}</h2>${info}
 <label class="field">${ui(label)}<input maxlength="100" autofocus required pattern=".*\\S.*"></label>
 <div class="actions"><button type="button" data-op="close">${ui('取消')}</button><button class="primary">${ui(submit)}</button></div>
 <p role="alert"></p></form>`);
 $('#opForm').onsubmit=e=>{
  e.preventDefault();
  if(!save($('#opForm input').value.trim()))$('#opForm [role=alert]').textContent=ui('未儲存，請檢查資料後再試。');
 };
}
function stockDialog(id){
 const p=db.products.find(x=>x.id===id);
 if(!p)return;
 openModal(uiTemplate`<div class="ops"><h2>販售狀態</h2><strong>${esc(p.sku)} · ${esc(p.name)}</strong>
 <p>暫停販售會保留商品卡。封存會從結帳頁隱藏，庫存與交易仍保留。</p>
 ${[['active','販售中'],['paused','暫停販售'],['archived','封存商品']].map(([s,label])=>`<button class="state-choice" data-op="state" data-id="${esc(id)}" data-state="${s}" aria-pressed="${(p.saleState||'active')===s}">${ui(label)}</button>`).join('')}
 <button data-op="close">取消</button></div>`);
}
function voidOrder(id){
 const t=db.transactions.find(x=>x.id===id);
 if(!t)return;
 orderDialog('作廢訂單',uiTemplate`<p>#${t.number} · ${money(t.total)}</p><p>保留原單及原因，返還庫存並扣除本筆營收。作廢後無法復原。</p>`,'作廢原因','確認作廢',reason=>{
  if(!reason||!db.transactions.includes(t))return false;
  const next={...db,transactions:db.transactions.filter(x=>x!==t),voids:[...(db.voids||[]),{order:t,reason,date:new Date().toISOString()}]};
  if(!persist(next))return false;
  closeModal();render();toast(ui('已作廢並返還庫存'));return true;
 });
}
function compareEvents(){
 const rows=eventBook.events.map(e=>{
  const {totals,rows}=revenueReport(e.data);
  return {...totals,qty:rows.reduce((s,r)=>s+r.qty,0),event:e};
 });
 openModal(uiTemplate`<div class="ops comparison"><h2>歷史場次比較</h2>
 <p>勾選場次比較整場表現，銷量包含贈品。</p><div class="compare-picks">${rows.map(({event:e},i)=>`<label><input type="checkbox" value="${i}" checked> ${esc(eventName(e))}</label>`).join('')}</div>
 <div id="comparisonRows" aria-live="polite"></div><button data-op="close">關閉</button></div>`);
 function draw(){
  const picks=[...document.querySelectorAll('.compare-picks input:checked')].map(b=>rows[b.value]);
  const max=Math.max(1,...picks.map(r=>r.revenue));
  $('#comparisonRows').innerHTML=picks.map(r=>uiTemplate`<article>
  <div class="row"><strong>${esc(eventName(r.event))}</strong><small>${r.event.start} – ${r.event.end}</small></div>
  <div class="compare-track"><i style="width:${r.revenue/max*100}%"></i></div>
  <div class="compare-values"><span>商品營收<b>${money(r.revenue)}</b></span><span>總成本<b>${money(r.cost)}</b></span><span>利潤<b class="${profitClass(r.profit)}">${profitText(r.profit)}</b></span><span>售出件數<b>${r.qty}</b></span></div></article>`).join('')||ui('請選擇場次');
 }
 $('.compare-picks').onchange=draw;draw();
}
document.addEventListener('click',e=>{
 const button=e.target.closest('[data-op]');
 if(!button)return;
 const {op,id,state}=button.dataset;
 switch(op){
 case 'stock':stockDialog(id);break;
 case 'state':{
  const next=structuredClone(db),p=next.products.find(x=>x.id===id);
  if(!p)return;
  if(state==='active')delete p.saleState;else p.saleState=state;
  if(persist(next)){closeModal();render()}break;
 }
 case 'void':voidOrder(id);break;
 case 'compare':compareEvents();break;
 case 'close':closeModal();break;
 }
});

// Keep the catalog, navigation, focus and unmodified images mounted while selling.
function refreshCounter(){
 if(page!=='shop'||!$('.catalog'))return render();
 refreshGiftCart();
 const t=priceCart(db,cart,code,manualCart),count=t.items.reduce((s,i)=>s+i.qty,0);
 if(count){lastSale=null;$('#lastSale')?.remove()}
 const items=new Map(db.products.map(p=>[p.id,p])),levels=stockSnapshot(db),offers=allPromotions(db);
 const focus=document.activeElement,attr=['add','minus','quantity'].find(k=>focus?.dataset?.[k]);
 const fromBag=focus?.closest('.checkout'),photo=focus?.classList.contains('photo');
 for(const old of document.querySelectorAll('.catalog .product[data-qty]')){
  const id=old.querySelector('.photo').dataset.add,q=Number(old.dataset.qty);
  if(q===(cart[id]||0))continue;
  const box=document.createElement('div');
  box.innerHTML=productCardHTML(items.get(id),q,levels.get(id),offers);
  wireCounter(box);old.replaceWith(box.firstElementChild);
 }
 if(!collapsed){
  const top=$('.cartitems')?.scrollTop||0,draft=$('#couponInput')?.value,expanded=$('.savings')?.open;
  const box=document.createElement('div');box.innerHTML=cartHTML(t,count);wireCounter(box);
  $('.checkout').replaceWith(box.firstElementChild);
  if($('.savings'))$('.savings').open=expanded??true;
  $('.cartitems').scrollTop=top;
  if($('#couponInput')){
   $('#couponInput').value=draft??code;
   $('#couponInput').onkeydown=e=>{if(e.key==='Enter')applyCoupon()};
  }
  bindBagTools();
 }else{
  const bar=$('.bagbar');
  if(bar)bar.textContent=ui('購物袋')+' · '+count+ui(' 件　應收金額 ')+money(t.total);
 }
 if(attr&&focus&&!focus.isConnected){
  const root=fromBag?$('.checkout'):$('.catalog');
  const target=[...root.querySelectorAll('[data-'+attr+']')].find(b=>b.dataset[attr]===focus.dataset[attr]&&b.classList.contains('photo')===photo);
  target?.focus({preventScroll:true});
 }
}

const marketThemes=[
 ['森林市集','#f6f7f3','#ffffff','#253c35','#285b4d','#52675d','#e3f1e9'],
 ['奶油紙張','#fff6e1','#fffdf6','#483620','#875317','#725839','#f9e7b9'],
 ['櫻花手帳','#fff3f5','#fffcfd','#492635','#91395d','#795263','#f8dce4'],
 ['海鹽藍','#edf6fa','#fcfeff','#19394c','#205f80','#47647a','#d6ecf5'],
 ['可可商店','#f4ebe4','#fffaf5','#3c291f','#674132','#715343','#e8d6c2']
];
function studioPanel(){
 const key=section||'design';
 document.querySelectorAll('[data-section]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.section===key)));
 const form=$('#designForm');
 for(const part of form.querySelectorAll('[data-studio]'))part.hidden=part.dataset.studio!==key;
 form.closest('.view').scrollTop=0;
 const tab=document.querySelector('.subnav [aria-pressed=true]');
 if(tab)tab.parentElement.scrollLeft=tab.offsetLeft-tab.parentElement.offsetLeft-12;
 slidePanel(form.querySelector('[data-studio="'+key+'"]'));
}
function bindStudio(){
 const form=$('#designForm');
 if(!form)return;
 const sections=[...form.querySelectorAll(':scope > .design-section')];
 const themes=document.createElement('div');themes.className='theme-shelf';themes.dataset.studio='look';
 themes.innerHTML=marketThemes.map(([name,bg,surface,text,accent,muted,photo],i)=>`<button type="button" data-theme="${i}" style="--paper:${bg};--ink:${text};--tone:${accent};--wash:${photo}"><span><i></i><i></i><i></i></span>${ui(name)}</button>`).join('');
 sections[2].before(themes);
 sections.forEach((part,i)=>{
  part.dataset.studio=['design','design','look','labels','labels','look','labels'][i];
  const heading=part.querySelector('h3');
  if(heading)heading.textContent=heading.textContent.replace(/^0\d\s*/,'');
 });
 form.querySelector('.design-intro').dataset.studio='design';
 const names=sections[1].querySelector('.formgrid'),nav=document.createElement('div');
 nav.className='design-section';nav.dataset.studio='labels';nav.innerHTML=ui('<h3>選單與頁面名稱</h3><div class="formgrid"></div>');
 nav.lastChild.append(...[...names.children].slice(2));sections[3].before(nav);
 themes.onclick=e=>{
  const b=e.target.closest('[data-theme]');if(!b)return;
  const values=themeValues(marketThemes[b.dataset.theme]);
  for(const [key,value] of Object.entries(values))form.elements[key].value=value;
  form.elements.accent.dispatchEvent(new Event('input',{bubbles:true}));
 };
 function mark(){
  for(const b of themes.children)b.setAttribute('aria-pressed',String(Object.entries(themeValues(marketThemes[b.dataset.theme])).every(([k,c])=>form.elements[k].value===c)));
 }
 form.addEventListener('input',mark);mark();studioPanel();
}


function wireCounter(root){
  disableInputHistory(root);
  root.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>action(b.dataset.action,b.dataset.id));
  root.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>change(b.dataset.add,1));
  root.querySelectorAll('[data-minus]').forEach(b=>b.onclick=()=>change(b.dataset.minus,-1));
  root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{delete manualCart[b.dataset.remove];declinedGifts.add(b.dataset.remove);refreshCounter()});
  bindQuantityInputs(root);applyButtonDesign(root);
 }

function filterCounter(){
 // Keep the IME input, coupon draft, order scroll and open discounts intact.
 const catalog=$('.catalog'),template=document.createElement('template');
 template.innerHTML=shopHTML();
 const updated=template.content.firstElementChild;
 const toolbar=catalog.querySelector('.toolbar');
 while(toolbar.nextElementSibling)toolbar.nextElementSibling.remove();
 updated.querySelector('.toolbar').remove();
 wireCounter(updated);
 catalog.append(...updated.childNodes);
 if(previewMode)$('.sectionline').lastElementChild.textContent=ui('試用優惠碼 BOOTH10');
 if($('#clearQuery'))$('#clearQuery').onclick=()=>{query='';selectShopCategory('所有')};
 if($('#lastSale'))$('#lastSale').onclick=()=>{orderSearch='#'+String(lastSale.number).padStart(4,'0');fromDay=toDay='';requestPageChange('history','')};
}
