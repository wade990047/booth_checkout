// pages/shop/shop.js

// The catalog is replaced on every render. Compare committed quantities, not
// the number currently being typed. A newly visible card has no prior state.
function shopCardMotion(before, after){
 if(before == null || before === after)return '';
 if(!before)return 'added';
 if(!after)return 'removed';
 return after > before ? 'more' : 'less';
}

function productCardHTML(p,previous,inventory,promotions){
 const n=inventory.remaining,unavailable=inventory.available===0;
 const offerCount=promotions.filter(r=>relatedPromotion(db,r,p)).length;
 const qty=cart[p.id]||0, motion=shopCardMotion(previous,qty);
 const price=money(p.price);
 return uiTemplate`<article class="product ${unavailable?'out':''}" data-qty="${qty}"${motion?' data-motion="'+motion+'"':''}>
  <button class="photo" data-add="${p.id}" ${unavailable?'disabled':''} aria-label="加入 ${esc(p.name)}"><img src="${esc(p.image||illustration(0))}" alt="${esc(p.name)}"></button>
  ${promotions.some(r=>productHasDiscount(db,r,p))?ui('<span class="badge">✦ 組合優惠</span>'):''}
  <button class="edit" data-action="edit" data-id="${p.id}" aria-label="編輯 ${esc(p.name)}">⋯</button>
  <div class="pcontent">
   <div class="sku-index"><span class="sku">${esc(p.sku)}</span></div>
   <h3>${esc(p.name)}</h3>
   <div class="row">
    <span class="price${price.length>=10?' long-price':''}">${price}</span>
    <span class="stock">${p.saleState?ui("暫停販售"):unavailable?ui(n<0?'⊘ 展示品已售':'⊘ 已售完'):n===0?ui('展示品 1 件'):ui('庫存 ')+n+(sellsDisplay(p)?ui(' ＋ 展示 1'):'')}</span>
   </div>
   <div class="promo">${offerCount?uiTemplate`${offerCount} 項優惠活動`:""}</div>
   ${displayNeeded(p.id,qty)}
   ${qty?uiTemplate`<div class="row selected"><span class="sub">已選數量</span>${qtyHTML(p.id,qty)}</div>`:''}
  </div>
 </article>`;
}

function shopHTML(){
 const previous=new Map(),levels=stockSnapshot(db),promotions=allPromotions(db);
 for(const card of document.querySelectorAll('.catalog .product[data-qty]')){
  previous.set(card.querySelector('.photo').dataset.add,Number(card.dataset.qty));
 }
 if(!db.categories.includes(category)||(db.hiddenCategories||[]).includes(category))category='所有';const products=sortProductItems(db.products).filter(p=>p.saleState!=="archived"&&(category==='所有'||inCategory(p,category))&&`${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase()));return uiTemplate`<section class="catalog"><div class="toolbar"><div class="tabs">${['所有',...db.categories.filter(c=>!(db.hiddenCategories||[]).includes(c))].map(c=>`<button data-category="${esc(c)}" aria-pressed="${category===c}" class="${category===c?'active':''}">${c==='所有'?ui(c):esc(c)}</button>`).join('')}</div><input id="search" class="search" aria-label="搜尋商品" placeholder="${innerWidth<801?ui('搜尋'):ui('搜尋商品名稱、編號')}" value="${esc(query)}"></div>${(query||category!=="所有")?ui('<button id="clearQuery">清除篩選</button>'):""}<div class="sectionline"><span>${category==='所有'?ui('所有商品'):esc(category)} <span>／ ${products.length} 件</span></span><span>依商品編號排序</span></div>${lastSale&&db.transactions.some(t=>t.id===lastSale.id)?uiTemplate`<button id="lastSale" aria-live="polite">上一筆 #${String(lastSale.number).padStart(4,"0")} · 已記錄 <b>${money(lastSale.total)}</b>　查看明細</button>`:""}<div class="grid">${products.map(p=>productCardHTML(p,previous.get(p.id),levels.get(p.id),promotions)).join('')}</div>${products.length===0?`<div class="empty"><div class="empty-icon">▧</div>${db.products.length?ui('沒有符合的商品'):ui('準備好，開始你的第一場小攤日常。')}<br>${db.products.length?'':uiTemplate`<button class="primary" data-action="new">＋ 建立第一件商品</button> <button data-action="demo">試用範例商品</button><p class="sub">試用不會改動原有資料，按「結束試用」即可退出。</p>`}</div>`:''}<p class="sub" style="margin-top:25px">✧ 可於商品與庫存勾選「販售展示品」；未勾選的商品在庫存 0 時停止販售。</p></section>`}
