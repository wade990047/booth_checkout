// features/cart/cart.js

function qtyHTML(id,q){const p=db.products.find(p=>p.id===id);return uiTemplate`<div class="qty"><button data-minus="${id}" aria-label="減少數量">−</button><input class="quantity-input" data-quantity="${id}" type="number" inputmode="numeric" min="0" max="${availableStock(db,p)}" step="1" value="${q}" aria-label="購買數量"><button data-add="${id}" aria-label="增加數量" ${q>=availableStock(db,p)?'disabled':''}>+</button></div>`}

function cartHTML(t,count){
 const {brand,tagline}=designSettings();
 return uiTemplate`<aside class="checkout"><div class="bag-heading"><h2>購物袋 <span>${count} 件</span></h2><button class="icon" data-action="toggle" aria-label="收合結帳區"><svg aria-hidden="true" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" viewBox="0 0 24 24"><path d="M4 12h13m-5-5 5 5-5 5M20 5v14"/></svg></button></div>
 <div class="paper-head"><b>${esc(brand)}</b><small>${esc(tagline)}${tagline?'　/　':''}RECEIPT</small></div>
 ${reviewHTML()}<div class="cartitems" role="region" tabindex="0" aria-label="購物袋商品清單">${t.items.length?t.items.map((i,index)=>uiTemplate`<div class="cartitem"><div class="row"><h4><small class="ticket-sku">${String(index+1).padStart(2,"0")}　/　${esc(i.sku)}</small>${esc(i.name)}</h4><button class="remove" data-remove="${i.id}" aria-label="移除 ${esc(i.name)}">×</button></div><span class="sub">${itemPriceText(i)}</span>${displayNeeded(i.id,i.qty)}${autoGiftQty[i.id]?uiTemplate`<div class="promo">滿額贈自動加入 ${autoGiftQty[i.id]} 件</div>`:''}<div class="row">${qtyHTML(i.id,i.qty)}<strong>${money(i.total)}</strong></div></div>`).join(''):reviewCart?'':ui('<div class="empty"><div class="empty-icon">♧</div>購物袋還空著<br><span class="sub">點選商品，開始這筆交易。</span></div>')}</div>${cartTools(t,count)}<div class="checkout-foot"><div id="checkoutFailure" role="alert"></div><div class="summary"><div class="row total"><span>應收金額</span><strong>${money(t.total)}</strong></div></div><div class="checkoutbtn"><button class="danger" data-action="clearBag" ${!count?'disabled':''}>清空購物袋</button><button class="primary" data-action="checkout" ${reviewCart||!count?'disabled':''}>結帳　${money(t.total)} →</button></div></div></aside>`}

function change(id,d){if(typeof reviewCart!=='undefined'&&reviewCart)return;const p=db.products.find(p=>p.id===id);const q=(cart[id]||0)+d;if(!p||p.saleState||q>availableStock(db,p))return toast(ui('數量已達可售上限，請確認庫存與展示品設定'));if(q<=0){delete manualCart[id];declinedGifts.add(id)}else{manualCart[id]=q;if(d<0&&autoGiftQty[id])declinedGifts.add(id);else declinedGifts.delete(id)}render('counter')}

function applyCoupon(){code=$('#couponInput').value.trim();render()}

function resetCart(){code="";orderNote="";reviewCart=false;manualCart={};cart={};autoGiftQty={};giftMessages=[];declinedGifts=new Set()}

function refreshGiftCart(){if(!reviewCart&&!Object.keys(manualCart).length){resetCart();return}const g=resolveGiftCart(db,manualCart,declinedGifts);cart=g.cart;autoGiftQty=g.auto;giftMessages=g.messages;declinedGifts=g.declined}

function setCartQuantity(id,value){if(typeof reviewCart!=='undefined'&&reviewCart)return;const q=clampQuantity(db,id,value);if(q<=0){delete manualCart[id];declinedGifts.add(id)}else{manualCart[id]=q;if(q<(cart[id]||0)&&autoGiftQty[id])declinedGifts.add(id);else declinedGifts.delete(id)}render('counter')}
function bindQuantityInputs(root=document){root.querySelectorAll('[data-quantity]').forEach(input=>{input.oninput=()=>{const max=clampQuantity(db,input.dataset.quantity,Infinity);if(Number(input.value)>max)input.value=max};input.onchange=()=>setCartQuantity(input.dataset.quantity,input.value);input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();input.blur()}}})}

 // Snapshot only the quoted lines, never product images or transaction history.
function quoteFor(data,requested,coupon,declined){
 const manual={};
 for(const [id,qty] of Object.entries(requested)){
  const q=clampQuantity(data,id,qty);
  if(q)manual[id]=q;
 }
 const gifts=resolveGiftCart(data,manual,new Set(declined));
 const t=priceCart(data,gifts.cart,coupon,manual);
 const lines=new Map(t.items.map(i=>{
  const p=data.products.find(p=>p.id===i.id);
  return [i.id,{name:i.name,sku:i.sku,qty:i.qty,display:i.qty>stock(data,p),price:i.original,total:i.total,gift:gifts.auto[i.id]||0}];
 }));
 const discounts=t.offers.map(o=>o.name+' −'+money(o.saving));
 if(t.coupon)discounts.push(t.coupon.code+' −'+money(t.discount));
 return {manual,lines,discounts,total:t.total};
}
function compareQuote(next,external=false){
 if(!reviewCart&&!Object.keys(manualCart).length)return null;
 const requested=reviewCart?.requested||{...manualCart};
 const before=reviewCart?.before||quoteFor(db,requested,code,declinedGifts);
 const after=quoteFor(next,requested,external?'':code,declinedGifts);
 const changes=[];
 for(const id of new Set([...before.lines.keys(),...after.lines.keys()])){
  const a=before.lines.get(id),b=after.lines.get(id);
  if(JSON.stringify(a)===JSON.stringify(b))continue;
  const label=x=>x?x.sku+' '+x.name+' × '+x.qty+' · '+money(x.total)+(x.display?' · '+ui('拿桌上展示品'):'')+(x.gift?' · '+ui('贈品')+' × '+x.gift:''):ui('無');
  changes.push(label(a)+' → '+(b?label(b):ui('已移除')));
 }
 if(before.discounts.join('、')!==after.discounts.join('、')){
  changes.push(ui('優惠')+' '+(before.discounts.join('、')||ui('無'))+' → '+(after.discounts.join('、')||ui('無')));
 }
 if(external&&code)changes.push(ui('請重新套用優惠碼'));
 if(changes.length||before.total!==after.total)changes.push(ui('應收金額')+' '+money(before.total)+' → '+money(after.total));
 return {requested,before,after,changes};
}
function applyQuote(diff){
 if(!diff)return;
 manualCart=diff.after.manual;
 reviewCart=diff.changes.length?diff:false;
 if(reviewCart&&page==='shop')collapsed=false;
}
function reviewHTML(){
 if(!reviewCart)return '';
 return uiTemplate`<section class="order-review" role="alert"><strong>這筆訂單已變更</strong>
 ${reviewCart.changes.map(line=>`<p>${esc(line)}</p>`).join('')}
 ${orderNote?`<p>${ui('訂單備註')} · ${esc(orderNote)}</p>`:''}
 <div class="actions"><button id="reviewStock">返回調整庫存</button><button id="acceptQuote" class="primary">確認變更</button></div></section>`;
}
function cartTools(t,count){
 if(!count)return '';
 const hints=promotionHints(t),saving=t.original-t.total;
 return uiTemplate`<div class="bag-tools">
 ${giftMessages.map(m=>`<div class="notice">${esc(giftMessageText(m))}</div>`).join('')}
 ${hints||t.coupon?uiTemplate`<details class="savings" open><summary>${saving?ui('已省')+' '+money(saving)+' · '+(t.offers.length+Number(!!t.coupon))+' '+ui('項優惠活動'):ui('優惠活動')}</summary>
 <div class="row sub"><span>商品小計</span><span>${money(t.original)}</span></div>${hints}
 ${t.coupon?uiTemplate`<div class="offerline row"><span>${esc(t.coupon.code)}</span><span>−${money(t.discount)}</span></div>`:''}</details>`:''}
 <div class="quick-tools">
 ${t.coupon?uiTemplate`<button class="code-chip" data-action="removeCode" aria-label="移除優惠碼">${esc(t.coupon.code)} ×</button>`:uiTemplate`<div class="coupon"><input id="couponInput" placeholder="優惠碼" aria-label="優惠碼" value="${esc(code)}"><button data-action="apply">套用</button></div>`}
 <button id="editBagNote" title="${esc(orderNote)}">${orderNote?esc(orderNote):ui('＋ 備註')}</button>
 </div>
 ${code&&!t.coupon?ui('<small role="alert">找不到此優惠碼，請重新輸入</small>'):''}
 </div>`;
}
function displayNeeded(id,qty){
 const p=db.products.find(x=>x.id===id);
 return qty>0&&p&&qty>stock(db,p)?ui('<strong class="pickup">拿桌上展示品</strong>'):'';
}
function bindBagTools(){
 if($('#editBagNote'))$('#editBagNote').onclick=()=>{
  openModal(uiTemplate`<h2>訂單備註</h2><textarea id="orderNote" maxlength="2000" rows="4">${esc(orderNote)}</textarea><div class="formactions"><button id="no">取消</button><button id="saveBagNote" class="primary">儲存</button></div>`);
  $('#no').onclick=closeModal;
  $('#saveBagNote').onclick=()=>{orderNote=$('#orderNote').value;closeModal();render()};
  $('#orderNote').focus();
 };
 if($('#reviewStock'))$('#reviewStock').onclick=()=>{inventoryQuery='';changeInventoryCategory('');requestPageChange('inventory')};
 if($('#acceptQuote'))$('#acceptQuote').onclick=()=>{reviewCart=false;if(!Object.keys(manualCart).length){resetCart();if(innerWidth<=800)collapsed=true}render()};
 if(reviewCart)document.querySelectorAll('[data-add],[data-minus],[data-remove],[data-quantity],[data-action="apply"],[data-action="removeCode"],#editBagNote').forEach(el=>el.disabled=true);
}
