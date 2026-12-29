const promotionLabels={bundle:'商品優惠組合',category:'分類滿額贈（免費贈品）',order_all:'全商品滿額折抵（訂單）',order_category:'指定分類滿額折抵（訂單）',nth_price:'第 n 件優惠價（較低價品項）',nth_percent:'第 n 件折扣（較低價品項）'};
function promotionDescription(r,progress=false){
 let lines=[];
 if(isOrderRule(r)){
  const s=promotionState(db,cart,r,undefined,manualCart),scope=r.type==='order_all'?ui('全商品'):uiTemplate`「${esc(r.category)}」分類商品`;
  lines=[uiTemplate`${scope}的商品優惠後小計每滿 ${money(r.threshold)}，訂單折抵 ${money(r.amount)}（不超過符合範圍小計）。`];
  if(r.excludedProductIds?.length)lines.push(ui('排除商品：')+sortProductItems(db.products.filter(p=>r.excludedProductIds.includes(p.id))).map(p=>esc(p.sku)+' · '+esc(p.name)).join('、'));
  if(progress)lines.push(uiTemplate`目前 ${money(s.basis)}，尚差 ${money(Math.max(0,r.threshold-s.basis))}`);
 }else if(isNthRule(r)){
  const state=promotionState(db,cart,r,undefined,manualCart);
  lines=[r.scope==='category'?uiTemplate`適用「${esc(r.category)}」分類`:ui('適用商品：')+sortProductItems(scopeProducts(db,r)).map(p=>esc(p.name)).join('、'),uiTemplate`每滿 ${r.nth} 件，較低價商品優惠 1 件，可重複累計。`,r.type==='nth_price'?ui('每件優惠價 ')+money(r.offer):ui('打 ')+r.rate+ui(' 折')];
  if(progress){lines.push(uiTemplate`目前 ${state.count} 件，可折扣 ${state.discountQty} 件`);for(const x of state.discounts)lines.push(uiTemplate`${esc(db.products.find(p=>p.id===x.productId)?.name)}：${x.discountQty} 件，優惠價 ${money(x.unit)}`)}
 }else if(r.type==='category'){
  const p=db.products.find(p=>p.id===r.productId);if(!p)return '';
  const state=promotionState(db,cart,r,undefined,manualCart);
  lines=[uiTemplate`「${esc(r.category)}」手動商品原價每滿 ${money(r.threshold)}，免費贈送 ${esc(p.name)} 1 件。`,uiTemplate`單筆最多贈送：${r.discountLimit??ui('不限制')} 件；贈品單價 0 元。`,ui('依滿額倍數自動加入，受可販售庫存限制；自動贈品不計入門檻。')];
  if(progress)lines.push(uiTemplate`目前金額 ${money(state.categoryTotal)}，可贈送 ${state.groups} 件`);
 }else{
  const p=db.products.find(p=>p.id===r.productId);if(!p)return '';
  lines=[ui('每折扣 1 件，需同時滿足以下一組條件：'),...sortProductItems([{id:p.id,qty:r.minQty||1},...(r.requires||[])].map(x=>({...x,sku:db.products.find(p=>p.id===x.id)?.sku||''}))).map(x=>{const item=db.products.find(p=>p.id===x.id);return uiTemplate`${esc(item?.name)}（${esc(item?.sku)}）至少 ${x.qty} 件`}),uiTemplate`每件優惠價 ${money(r.offer)}；${r.discountLimit==null?ui("每單不限組數"):uiTemplate`每筆最多 ${r.discountLimit} 件`}`,ui('每件折扣各需一組條件數量；不足一組不折扣。')];
  if(progress){const state=promotionState(db,cart,r,undefined,manualCart);lines.push(uiTemplate`目前符合 ${state.groups} 組，可折扣 ${state.discountQty} 件`)}
 }
 return lines.map(x=>'<div>'+x+'</div>').join('');
}
function promotionHints(t){return allPromotions(db).filter(r=>promotionState(db,cart,r,t.items,manualCart).relevant).map(r=>{const s=promotionState(db,cart,r,t.items,manualCart),used=t.offers.find(o=>o.id===r.id);return `<details class="offer-detail ${used?'applied':'pending'}"><summary><span>✦ ${esc(r.name)}</span><small>${used?ui('已套用 −')+money(used.saving):s.eligible?(s.saving>0?ui('已達標，採較優惠活動'):ui('已達標，無可折抵金額')):ui('尚未達標')}</small></summary><div class="offer-description">${promotionDescription(r,true)}</div></details>`}).join('')}
function ticketValue(r){
 if(isOrderRule(r))return '−'+money(r.amount);
 if(r.type==='category')return ui('免費贈品');
 if(r.type==='nth_percent')return '−'+Number(((10-r.rate)*10).toFixed(2))+'%';
 return money(r.offer);
}
function ticketHTML(title,kind,value,actions,details,tone){
 return `<article class="offer-ticket ${tone}">
  <div class="ticket-body"><small>${kind}</small><h3>${esc(title)}</h3>${details}</div>
  <div class="ticket-stub"><strong>${value}</strong><div class="actions">${actions}</div></div>
 </article>`;
}
let activePromotionId='';
function promotionSummary(r){
 const text=(zh,en,ja)=>({en,ja}[currentLanguage()]||zh);
 const product=id=>esc(db.products.find(p=>p.id===id)?.name||ui('商品'));
 const cap=r.discountLimit==null?ui('每單不限組數'):text('每單最多 '+r.discountLimit+' 件','Up to '+r.discountLimit+' per order','1注文につき最大'+r.discountLimit+'点');
 const threshold=scope=>text(scope+'每滿 '+money(r.threshold),scope+' · every '+money(r.threshold),scope+' · '+money(r.threshold)+' ごと');
 if(isOrderRule(r)){
  const excluded=r.excludedProductIds||[];
  return [threshold(r.type==='order_all'?ui('全商品'):esc(r.category)),ui('訂單折抵'),ticketValue(r),
   text('依優惠後小計累計','Based on the discounted subtotal','割引後の小計で計算')+(excluded.length?' · '+ui('排除商品：')+excluded.map(product).join('、'):'')];
 }
 if(isNthRule(r)){
  const scope=r.scope==='category'?esc(r.category):scopeProducts(db,r).map(p=>esc(p.name)).join('、');
  return [scope+text('每滿 '+r.nth+' 件',' · every '+r.nth+' items',' · '+r.nth+'点ごと'),text('較低價品項','Lowest-priced item','低価格の商品'),
   r.type==='nth_percent'?text(r.rate+' 折',ticketValue(r),ticketValue(r)):money(r.offer),text('每組優惠 1 件','One discount per group','1組につき1点')];
 }
 if(r.type==='category')return [threshold(esc(r.category)),product(r.productId),text('送 1 件','1 free','1点無料'),cap];
 const need=[{id:r.productId,qty:r.minQty||1},...(r.requires||[])].map(x=>product(x.id)+' × '+x.qty);
 return [need.join(' ＋ '),product(r.productId)+' · '+ui('優惠價'),money(r.offer),text('每組優惠 1 件','One discount per group','1組につき1点')+' · '+cap];
}
function promotionBoardHTML(){
 const data=allPromotions(db),groups=[[],[],[]];
 const selected=data.find(r=>r.id===activePromotionId)||data[0];
 activePromotionId=selected?.id||'';
 for(const r of data)groups[isOrderRule(r)?2:r.type==='category'?1:0].push(r);
 const header=uiTemplate`<header><div><h2>優惠活動 <small>(${data.length})</small></h2><p>同商品擇最優惠活動，再套用訂單折抵與優惠碼。</p></div>
 <button class="primary" id="testOffers" ${db.products.length?'':'disabled'}>優惠試算</button></header>`;
 if(!selected)return uiTemplate`<section class="view deals">${header}<div class="empty">新增第一個優惠活動，讓組合優惠更好管理。</div></section>`;
 const stage=['商品優惠','滿額贈品','訂單折抵'].map((label,n)=>`<div><h3><i>0${n+1}</i>${ui(label)}</h3>
 ${groups[n].map(r=>`<button data-pick="${esc(r.id)}" aria-pressed="${selected===r}" aria-controls="promotionInfo"><span>${esc(r.name)}</span><b>${r.type==='category'?ui('免費贈品'):r.type==='nth_percent'&&currentLanguage()==='zh-Hant'?r.rate+' 折':ticketValue(r)}</b></button>`).join('')||'<p>—</p>'}</div>`).join('');
 const [condition,label,value,rule]=promotionSummary(selected);
 return uiTemplate`<section class="view deals">${header}<div class="stage">${stage}</div>
 <article class="explain" id="promotionInfo"><div class="cap"><div><small>${ui(promotionLabels[selected.type])}</small><h2>${esc(selected.name)}</h2></div>
 <div class="manage"><button data-action="editPromotion" data-id="${esc(selected.id)}">編輯</button><button class="danger" data-action="deletePromotion" data-id="${esc(selected.id)}">刪除</button></div></div>
 <div class="flow"><div><small>達成條件</small><h3>${condition}</h3></div><div><small>${label}</small><h3>${value}</h3></div><div><small>套用規則</small><h3>${rule}</h3></div></div>
 <div class="rules">${promotionDescription(selected)}</div></article></section>`;
}
function bindPromotionBoard(){
 document.querySelectorAll('.deals [data-pick]').forEach(button=>button.onclick=()=>{
  activePromotionId=button.dataset.pick;
  const view=$('.deals'),top=view.scrollTop;
  render();
  $('.deals').scrollTop=top;
  $('.deals [aria-pressed=true]').focus({preventScroll:true});
  if(matchMedia('(max-width:760px)').matches)$('#promotionInfo').scrollIntoView({block:'nearest'});
 });
}
function promotionsHTML(codes=false){
 if(!codes)return promotionBoardHTML();
 const cards=db.coupons.map((c,index)=>ticketHTML(c.code,ui('優惠碼'),
  c.type==='percent'?'−'+c.value+'%':'−'+money(c.value),
  uiTemplate`<button data-action="editCode" data-id="${index}">編輯</button><button class="danger" data-action="deleteCode" data-id="${index}">刪除</button>`,'','code-ticket'));
 const rules='每筆使用一組，於商品與訂單優惠後折抵。';
 return uiTemplate`<section class="view offer-list">
  <div class="ticket-intro"><p>${ui(rules)}</p><button class="primary" id="testOffers" ${db.products.length?'':'disabled'}>優惠試算</button></div>
  ${cards.join('')||`<div class="empty">${ui('尚無優惠碼')}</div>`}
 </section>`;
}
// Simulations use an independent requested cart. No write, checkout or stock change.
function simulateOffers(data,manual,coupon){
 const gifts=resolveGiftCart(data,manual);
 return {quote:priceCart(data,gifts.cart,coupon,manual),gifts};
}
function offerSimulator(){
 const products=sortProductItems(db.products);
 openModal(uiTemplate`<div id="offerTest"><h2>優惠試算</h2><p>只試算已儲存的優惠，不會扣庫存或修改購物袋。</p>
 <div class="test-items">${products.map((p,i)=>uiTemplate`<label><span>${esc(p.sku)} · ${esc(p.name)}<small>${money(p.price)}　合計可售 ${availableStock(db,p)}</small></span>
 <input type="number" inputmode="numeric" data-line="${i}" min="0" max="${availableStock(db,p)}" value="0" ${availableStock(db,p)?'':'disabled'}></label>`).join('')}</div>
 <label>優惠碼<select id="testCoupon"><option value="">不使用優惠碼</option>${db.coupons.map(c=>`<option>${esc(c.code)}</option>`).join('')}</select></label>
 <output aria-live="polite"></output><div class="formactions"><button id="endTest">關閉</button></div></div>`);
 const root=$('#offerTest'),result=root.querySelector('output');
 function update(){
  const manual={};
  for(const el of root.querySelectorAll('input')){
   if(!el.validity.valid){result.textContent=ui('請輸入可售範圍內的整數');return}
   if(+el.value>0)manual[products[el.dataset.line].id]=+el.value;
  }
  const {quote:q,gifts}=simulateOffers(db,manual,$('#testCoupon').value);
  result.innerHTML=uiTemplate`<p>商品小計 ${money(q.original)}</p>
   ${q.offers.map(o=>`<div>${esc(o.name)}　−${money(o.saving)}</div>`).join('')}
   ${q.coupon?`<div>${esc(q.coupon.code)}　−${money(q.discount)}</div>`:''}
   ${products.filter(p=>gifts.auto[p.id]).map(p=>uiTemplate`<div>免費贈品 · ${esc(p.name)} × ${gifts.auto[p.id]}</div>`).join('')}
   ${gifts.messages.map(m=>`<p>${esc(giftMessageText(m))}</p>`).join('')}
   <strong>應收金額 ${money(q.total)}</strong>`;
 }
 root.oninput=update;$('#endTest').onclick=closeModal;update();
}

function promotionForm(id){
 if(!db.products.length)return toast(ui('請先新增商品'));
 const old=allPromotions(db).find(r=>r.id===id),r={productId:sortProductItems(db.products)[0].id,name:'',type:'bundle',offer:0,minQty:1,discountLimit:null,requires:[],category:db.categories[0]||'',threshold:500,amount:50,scope:'products',productIds:[],nth:2,rate:6,...old};
 openModal(uiTemplate`<div class="row"><h2>${id?ui('設定優惠活動'):ui('新增優惠活動')}</h2><button id="promoClose" class="icon">×</button></div><form id="promotionForm"><div class="formgrid">
 <label class="field">活動名稱<input name="name" required maxlength="80" value="${esc(r.name)}"></label>
 <label class="field">活動類型<select name="type">${promotionOptions(r.type)}</select></label>
 <label class="field rule-legacy">折抵商品<select name="productId">${sortProductItems(db.products).map(p=>`<option value="${p.id}" ${p.id===r.productId?'selected':''}>${esc(p.sku)} · ${esc(p.name)}</option>`).join('')}</select></label>
 <label class="field rule-bundle">每組折扣所需本商品件數<input name="minQty" type="number" min="1" step="1" required value="${r.minQty}"></label>
 <label class="field rule-price">每件優惠價格（NT$）<input name="offer" type="number" min="0" step="1" required value="${r.offer}"><small class="sub rule-nth">第 n 件活動按組數折扣較低價商品，不提高原價。</small></label>
 <label class="field rule-legacy"><span id="limitLabel">每筆最多折扣件數（留白＝全部）</span><input name="discountLimit" type="number" min="1" step="1" value="${r.discountLimit??''}"></label>
 <label class="field rule-nth">適用範圍<select name="scope"><option value="products" ${r.scope==='products'?'selected':''}>指定商品組合（任選累計件數）</option><option value="category" ${r.scope==='category'?'selected':''}>指定分類（同類別任選）</option></select></label>
 <label class="field rule-nth">第 n 件（累計滿幾件）<input name="nth" type="number" min="2" step="1" required value="${r.nth}"><small class="sub">每滿 n 件折扣 1 件；例如 n＝2，買 4 件折扣 2 件。</small></label>
 <label class="field rule-rate">第 n 件打幾折<input name="rate" type="number" min="0.1" max="9.9" step="0.1" required value="${r.rate}"><small class="sub">6 = 六折，8.5 = 八五折；單件金額四捨五入至整元。</small></label>
 <label class="field rule-category">指定分類<select name="category">${db.categories.map(c=>`<option ${c===r.category?'selected':''}>${esc(c)}</option>`).join('')}</select></label>
 <label class="field rule-threshold">滿額門檻（NT$）<input name="threshold" type="number" min="1" step="1" required value="${r.threshold}"></label>
 <label class="field rule-amount"><span id="amountLabel">折抵金額（NT$）</span><input name="amount" type="number" min="1" step="1" required value="${r.amount}"></label>
 <div class="field full rule-exclusions"><span>排除商品（選填）</span><div id="excludedRows"></div><button type="button" id="addExcluded">＋ 新增排除商品</button><small class="sub">排除商品不計入滿額門檻，也不分攤此活動折扣。</small></div><p class="sub full" id="ruleExplanation"></p>
 <div class="field full" id="bindingField"><span id="bindingLabel">綁定其他商品（全部條件須同時滿足）</span><input id="promoSearch" type="search" placeholder="搜尋商品名稱、編號或分類"><div id="promoRequirements" class="requirements"></div><small id="promoNoMatches" class="sub" hidden>沒有符合商品；已選條件仍會保留。</small></div>
 </div><div class="formactions"><button class="primary" type="submit">儲存優惠活動</button></div></form>`);
 $('#promoClose').onclick=closeModal;const f=$('#promotionForm');let selected=new Map((r.requires||[]).map(x=>[x.id,x.qty])),pool=new Set(r.productIds||[]);
 let exclusions=[...(r.excludedProductIds||[])];
 const drawExcluded=()=>{const box=$('#excludedRows');box.innerHTML=exclusions.map((id,index)=>uiTemplate`<div class="row" style="margin-bottom:8px"><select data-excluded="${index}" aria-label="排除商品"><option value="">選擇商品</option>${sortProductItems(db.products).map(p=>`<option value="${p.id}" ${p.id===id?'selected':''} ${exclusions.includes(p.id)&&p.id!==id?'disabled':''}>${esc(p.sku)} · ${esc(p.name)}</option>`).join('')}</select><button type="button" data-remove-excluded="${index}">移除</button></div>`).join('');box.querySelectorAll('[data-excluded]').forEach(x=>x.onchange=()=>{exclusions[+x.dataset.excluded]=x.value;drawExcluded()});box.querySelectorAll('[data-remove-excluded]').forEach(x=>x.onclick=()=>{exclusions.splice(+x.dataset.removeExcluded,1);drawExcluded()})};
 $('#addExcluded').onclick=()=>{exclusions.push('');drawExcluded()};drawExcluded();
 const search=()=>{let n=0;document.querySelectorAll('#promoRequirements .requirement').forEach(row=>{row.hidden=!row.dataset.search.includes($('#promoSearch').value.trim().toLowerCase());if(!row.hidden)n++});$('#promoNoMatches').hidden=n>0};$('#promoSearch').oninput=search;
 const draw=()=>{const nth=isNthRule({type:f.elements.type.value});$('#promoRequirements').innerHTML=(nth?sortedBindings():sortedBindings(f.elements.productId.value)).map(p=>`<div class="requirement ${nth?'pool-row':''}" data-search="${esc((p.name+' '+p.sku+' '+productCategories(p).join(' ')).toLowerCase())}"><input type="checkbox" id="pr-${p.id}" data-bind="${p.id}" ${(nth?pool.has(p.id):selected.has(p.id))?'checked':''}><label for="pr-${p.id}">${esc(p.name)}<small>${esc(p.sku)} · ${esc(productCategories(p).join("、"))} · ${money(p.price)}</small></label>${nth?'':uiTemplate`<input type="number" min="1" step="1" data-bindqty="${p.id}" value="${selected.get(p.id)||1}" aria-label="${esc(p.name)}最低件數"><span>件</span>`}</div>`).join('');search()};
 $('#promoRequirements').onchange=()=>{const nth=isNthRule({type:f.elements.type.value});document.querySelectorAll('[data-bind]').forEach(c=>{const id=c.dataset.bind;if(nth){if(c.checked)pool.add(id);else pool.delete(id)}else{if(c.checked)selected.set(id,+document.querySelector(`[data-bindqty="${id}"]`).value);else selected.delete(id)}})};
 const type=()=>{const t=f.elements.type.value,nth=isNthRule({type:t}),order=isOrderRule({type:t}),legacy=!nth&&!order;const visibility={'.rule-exclusions':order,'.rule-legacy':legacy,'.rule-bundle':t==='bundle','.rule-price':t==='bundle'||t==='nth_price','.rule-nth':nth,'.rule-rate':t==='nth_percent','.rule-category':t==='category'||t==='order_category'||nth&&f.elements.scope.value==='category','.rule-threshold':t==='category'||order,'.rule-amount':order};for(const [selector,show] of Object.entries(visibility))document.querySelectorAll(selector).forEach(el=>{el.hidden=!show;el.querySelectorAll('input,select').forEach(x=>x.disabled=!show)});$('#limitLabel').textContent=t==='category'?ui('單筆最多贈送件數（留白＝不限制）'):ui('每筆最多折扣件數（留白＝全部）');$('#bindingField').hidden=order||t==='category'||nth&&f.elements.scope.value==='category';$('#bindingLabel').textContent=nth?ui('適用商品（可複選；不必每種都購買，合計件數達標即可）'):ui('綁定其他商品（全部條件須同時滿足）');$('#amountLabel').textContent=order?ui('訂單折抵金額（NT$）'):ui('折抵商品每件折抵（NT$）');$('#ruleExplanation').textContent=order?ui('以適用商品優惠後小計判斷，滿額折抵按倍數累計；每筆訂單擇一最優惠訂單活動，再套用優惠碼。'):nth?ui('每滿 n 件折扣 1 件，依原價由低至高套用，可重複累計。'):t==='category'?ui('每滿一次門檻免費送 1 件，上限留白不限制；自動贈品不計入門檻，不足庫存時只加入可販售數量。'):ui('每件折扣各需一組條件數量；不足一組不折扣。');draw()};
 f.elements.type.onchange=type;f.elements.scope.onchange=type;f.elements.productId.onchange=()=>{selected.delete(f.elements.productId.value);draw()};type();
 f.onsubmit=e=>{e.preventDefault();const v=Object.fromEntries(new FormData(f)),n={id:old&&!id.startsWith('legacy:')?id:uid(),name:v.name.trim(),type:v.type};
  if(isOrderRule(n))Object.assign(n,{threshold:+v.threshold,amount:+v.amount,excludedProductIds:[...new Set(exclusions.filter(Boolean))],...(n.type==='order_category'?{category:v.category}:{})});
  else if(isNthRule(n))Object.assign(n,{scope:v.scope,category:v.category,productIds:[...pool],nth:+v.nth,...(n.type==='nth_price'?{offer:+v.offer}:{rate:+v.rate})});
  else Object.assign(n,{productId:v.productId,minQty:n.type==='category'?1:+v.minQty,discountLimit:v.discountLimit===''?null:+v.discountLimit,requires:n.type==='category'?[]:[...selected].filter(([id])=>id!==v.productId).map(([id,qty])=>({id,qty})),...(n.type==='bundle'?{offer:+v.offer}:{category:v.category,threshold:+v.threshold})});
  const next=structuredClone(db);if(id)removePromotion(next,id);next.promotions=[...(next.promotions||[]),n];if(!validPromotions(next))return toast(ui('請確認活動名稱、適用商品／分類、件數與金額；組合優惠價不可高於定價'));if(persist(next)){activePromotionId=n.id;closeModal();render();toast(ui('優惠活動已儲存'))}
 };
}
function sortedBindings(targetId){const target=db.products.find(p=>p.id===targetId);return db.products.filter(p=>p.id!==targetId).sort((a,b)=>{const aa=productCategories(a).some(c=>target&&inCategory(target,c)),bb=productCategories(b).some(c=>target&&inCategory(target,c));return Number(bb)-Number(aa)||a.category.localeCompare(b.category,'zh-TW')||a.sku.localeCompare(b.sku,'zh-TW',{numeric:true})})}
function removePromotion(next,id){if(id.startsWith('legacy:')){const p=next.products.find(p=>'legacy:'+p.id===id);if(p){p.offer=null;p.requires=[]}}else next.promotions=(next.promotions||[]).filter(r=>r.id!==id)}
function changeCategoryPrefix(data,category,prefix){const old=data.categoryIds?.[category]||'';for(const p of data.products.filter(p=>p.category===category)){p.baseSku=p.baseSku??(old&&p.sku.startsWith(old)?p.sku.slice(old.length):p.sku);p.sku=prefix+p.baseSku}data.categoryIds={...(data.categoryIds||{}),[category]:prefix};syncTransactionSkus(data)}
function bindCategoryEditor(){const f=$('#productForm'),input=$('#existingCategoryId');const sync=()=>{input.disabled=!f.elements.category.value;$('#saveCategoryPrefix').disabled=!f.elements.category.value;input.value=productDraft.categoryIds?.[f.elements.category.value]||'';updateSkuPreview();sortProductRequirements()};const previous=f.elements.category.onchange;f.elements.category.onchange=()=>{previous?.();sync()};input.oninput=updateSkuPreview;$('#saveCategoryPrefix').onclick=()=>{const c=f.elements.category.value;if(!c)return toast(ui('請先選擇分類'));const next=structuredClone(productDraft);changeCategoryPrefix(next,c,input.value.trim());if(new Set(next.products.map(p=>p.sku.toLowerCase())).size!==next.products.length)return toast(ui('變更後商品編號重複，請調整分類編號'));productDraft=next;updateSkuPreview();toast(ui('新分類與編號將隨商品一起儲存。'))};sync()}
function sortProductRequirements(){const f=$("#productForm"),category=f.elements.category.value,box=f.querySelector(".requirements");const rows=[...box.querySelectorAll(".requirement")];rows.sort((a,b)=>{const x=db.products.find(p=>p.id===a.querySelector("[data-req]").dataset.req),y=db.products.find(p=>p.id===b.querySelector("[data-req]").dataset.req);return Number(inCategory(y,category))-Number(inCategory(x,category))||x.category.localeCompare(y.category,"zh-TW")||x.sku.localeCompare(y.sku,"zh-TW",{numeric:true})});rows.forEach(row=>box.append(row))}

function promotionOptions(current){
 const types={'商品優惠組合':['bundle'],'分類滿額贈':['category'],'滿額折抵':['order_all','order_category'],'第 n 件優惠':['nth_price','nth_percent']};
 return Object.entries(types).map(([group,keys])=>
  `<optgroup label="${ui(group)}">${keys.map(key=>`<option value="${key}" ${key===current?'selected':''}>${ui(promotionLabels[key])}</option>`).join('')}</optgroup>`
 ).join('');
}
