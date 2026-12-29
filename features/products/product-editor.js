let productDraft;
// features/products/product-editor.js

function previousProductDraft(target,source,product){
 const draft=structuredClone(target),item=structuredClone(product);
 for(const category of productCategories(item)){
  if(draft.categories.includes(category))continue;
  draft.categories.push(category);
  draft.categoryIds={...draft.categoryIds,[category]:source.categoryIds?.[category]||''};
  if(source.hiddenCategories?.includes(category))draft.hiddenCategories=[...(draft.hiddenCategories||[]),category];
 }
 const prefix=source.categoryIds?.[item.category]||'';
 item.baseSku??=item.sku.startsWith(prefix)?item.sku.slice(prefix.length):item.sku;
 const used=new Set(target.products.map(p=>p.sku.toLowerCase()));
 const taken=base=>used.has(categorySku(draft,item.category,base).toLowerCase());
 if(taken(item.baseSku)){
  let n=BigInt(nextNumericSku(draft,item.category));
  while(taken(String(n)))n++;
  item.baseSku=String(n);
 }
 // A single product cannot inherit references to other events' product IDs.
 if(item.requires?.length){
  Object.assign(item,{requires:[],offer:null,offerName:'',discountLimit:null,minQty:1});
 }
 delete item.id;
 return {draft,item};
}
function bindPreviousProducts(){
 if(previewMode)return;
 const sources=eventBook.events.filter(e=>e.id!==eventBook.active&&e.data.products.length);
 if(!sources.length)return;
 const form=$('#productForm');
 form.insertAdjacentHTML('beforebegin',uiTemplate`<details class="past-products">
  <summary>從其他活動選擇商品</summary>
  <label>來源活動<select id="pastEvent"></select></label>
  <label>搜尋商品<input id="pastSearch" type="search" placeholder="搜尋商品名稱、編號或分類"></label>
  <label>選擇商品<select id="pastProduct"></select></label>
  <p>帶入商品與分類，預填來源活動的起始庫存，可自行修改。跨商品優惠、交易與成本不會一併帶入。</p>
  <button type="button" id="usePast">帶入商品資料</button></details>`);
 const event=$('#pastEvent'),search=$('#pastSearch'),list=$('#pastProduct'),button=$('#usePast');
 for(const source of sources)event.add(new Option(eventName(source)+' · '+source.start,source.id));
 const sourceData=()=>sources.find(e=>e.id===event.value).data;
 function refresh(){
  const term=search.value.toLowerCase().trim();
  const matches=sortProductItems(sourceData().products).filter(p=>[p.name,p.sku,...productCategories(p)].join(' ').toLowerCase().includes(term));
  list.replaceChildren(...matches.map(p=>new Option(p.sku+' · '+p.name+' · '+money(p.price),p.id)));
  button.disabled=list.disabled=!matches.length;
  if(!matches.length)list.add(new Option(ui('沒有符合的商品'),''));
 }
 event.onchange=()=>{search.value='';refresh()};
 search.oninput=refresh;
 refresh();
 let dirty=false;
 form.addEventListener('input',()=>{dirty=true});
 button.onclick=()=>{
  const source=sourceData(),product=source.products.find(p=>p.id===list.value);
  if(!product)return;
  if((dirty||editingImage||form.elements.name.value)&&!window.confirm(ui('帶入商品會取代目前表單內容，確定繼續？')))return;
  const {draft,item}=previousProductDraft(db,source,product);
  productDraft=draft;
  productForm(null,item);
  $('#modal').scrollTop=0;
  $('#productForm').elements.name.focus({preventScroll:true});
 };
}

function productForm(id,keep){if(!keep)productDraft=structuredClone(db);editId=id||null;const p=keep||db.products.find(p=>p.id===id)||{sku:'',name:'',category:'',categories:[],price:0,initial:0,sellDisplay:true,offer:null,minQty:1,requires:[],offerName:'',image:''};if(!id&&!keep)p.baseSku=nextNumericSku(productDraft||db,p.category);editingImage=p.image||'';openModal(uiTemplate`<div class="row"><h2>${id?ui('編輯商品'):ui('新增一件小美好')}</h2><button id="close" class="icon">×</button></div><p class="sub">建立商品後，商品與庫存會同步新增資料。</p><form id="productForm"><div class="formgrid"><label class="field">商品名稱<input name="name" required maxlength="80" value="${esc(p.name)}"></label><label class="field">商品編號<input name="sku" required maxlength="30" value="${esc(p.baseSku??p.sku)}"><small id="skuPreview" class="sub"></small></label><div class="field">所屬分類（可複選，可不選）<div id="productCategories">${productDraft.categories.map(c=>`<label><input type="checkbox" name="categories" value="${esc(c)}" ${productCategories(p).includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div><span>編號繼承分類</span><div class="row"><select name="category"><option value="">不套用分類 ID</option>${productDraft.categories.filter(c=>productCategories(p).includes(c)).map(c=>`<option ${p.category===c?'selected':''}>${esc(c)}</option>`).join('')}</select><button type="button" id="newCategory" aria-label="新增分類">＋</button></div><label class="field category-prefix">分類編號（可留白，留白為不啟用）<div class="row"><input id="existingCategoryId" maxlength="30" placeholder="例如 LT-"><button type="button" id="saveCategoryPrefix">套用分類編號</button></div><small class="sub">新分類與編號將隨商品一起儲存。</small></label><div id="categoryCreate" class="hide"><input id="categoryName" placeholder="新分類名稱" aria-label="新分類名稱" maxlength="30"><input id="categoryId" placeholder="分類 ID（選填，例如 LT-）" aria-label="分類 ID" maxlength="30"><small class="sub">有填 ID：商品編號 = 分類 ID + 原填編號；不自動添加分隔符號。</small><label class="category-visibility"><input type="checkbox" id="newCategoryVisible" checked>顯示於商品選購上方</label><button type="button" id="saveCategory">新增分類</button></div></div><label class="field">商品定價（NT$）<input name="price" type="number" min="0" step="1" required value="${p.price}"></label><label class="field">起始庫存<input name="initial" type="number" min="${Math.max(0,id?sold(db,id)-1:0)}" step="1" required value="${p.initial}"></label><div class="full">${displaySwitch(p,true)}<p class="sub" id="stockHint" role="status"></p></div><div class="full upload"><img id="imagePreview" src="${esc(editingImage||illustration(0))}" alt="商品圖片預覽"><div><strong>商品圖片</strong><p class="sub">上傳後可調整裁切位置、縮放與輸出尺寸。</p><input id="imageFile" type="file" accept="image/*"></div></div><div class="full divider">✦ 商品優惠設定</div><label class="field">優惠價（留白表示不啟用）<input name="offer" type="number" min="0" step="1" value="${p.offer??''}"></label><label class="field">活動名稱<input name="offerName" value="${esc(p.offerName)}" placeholder="例如：明信片與提袋組合"></label><label class="field">每組折扣所需本商品件數<input name="minQty" type="number" min="1" step="1" required value="${p.minQty||1}"></label><label class="field">每筆訂單最多折扣件數（留白＝全部）<input name="discountLimit" type="number" min="1" step="1" value="${p.discountLimit??''}"><small class="sub">每件折扣各需一組條件數量；不足一組不折扣。</small></label><div class="full field">綁定其他商品（可複選；全部條件須同時滿足）<input id="requirementSearch" type="search" placeholder="搜尋商品名稱、編號或分類" aria-label="搜尋綁定商品"><div class="requirements">${sortedBindings(id).map(x=>{const r=p.requires?.find(r=>r.id===x.id);return uiTemplate`<div class="requirement" data-search="${esc((x.name+' '+x.sku+' '+productCategories(x).join(' ')).toLowerCase())}"><input type="checkbox" id="req-${x.id}" data-req="${x.id}" ${r?'checked':''}><label for="req-${x.id}">${esc(x.name)}<small>${esc(x.sku)} · ${esc(productCategories(x).join("、"))}</small></label><input type="number" data-reqqty="${x.id}" min="1" step="1" value="${r?.qty||1}" aria-label="${esc(x.name)}最低件數"><span>件</span></div>`}).join('')||ui('<span class="sub">新增其他商品後，即可設定組合條件。</span>')}</div><span id="requirementEmpty" class="sub" hidden>沒有符合的商品，已勾選條件仍會保留。</span></div></div><div class="formactions">${id?ui('<button type="button" id="deleteProduct" class="danger">刪除商品</button>'):''}<button type="button" id="back">取消</button><button class="primary" type="submit">儲存商品</button></div></form>`);$('#close').onclick=$('#back').onclick=closeModal;$('#newCategory').onclick=()=>$('#categoryCreate').classList.toggle('hide');$('#saveCategory').onclick=()=>{const n=$('#categoryName').value.trim(),prefix=$('#categoryId').value.trim();if(!n)return toast(ui('請輸入分類名稱'));if(n==='所有')return toast(ui('「所有」為保留名稱'));if(productDraft.categories.includes(n))return toast(ui('分類名稱已存在，請從選單選擇'));const next=structuredClone(productDraft);next.categories.push(n);next.categoryIds={...(next.categoryIds||{}),[n]:prefix};if(!$('#newCategoryVisible').checked)next.hiddenCategories=[...(next.hiddenCategories||[]),n];productDraft=next;const label=document.createElement('label'),checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.name='categories';checkbox.value=n;checkbox.checked=true;label.append(checkbox,document.createTextNode(n));$('#productCategories').append(label);$('#productForm').elements.category.add(new Option(n,n));$('#productForm').elements.category.value=n;$('#categoryCreate').classList.add('hide');$('#existingCategoryId').value=prefix;if(!editId)$('#productForm').elements.sku.value=nextNumericSku(productDraft||db,n);updateSkuPreview()};bindProductExtras();bindCategoryEditor();bindProductCategories();
 if(!id)bindPreviousProducts();
 const fields=$('#productForm').elements;
 const explainStock=()=>{
  if(fields.initial.value===''){
   $('#stockHint').textContent=ui('請填寫本場起始庫存，沒有一般庫存請填 0。');
   return;
  }
  const remaining=fields.initial.valueAsNumber-(id?sold(db,id):0);
  $('#stockHint').textContent=stockHint({sellDisplay:fields.allowDisplay.checked},remaining,remaining<0);
 };
 bindDisplaySlide(fields.allowDisplay);
 fields.initial.oninput=fields.allowDisplay.onchange=explainStock;explainStock();$('#imageFile').onchange=e=>{const file=e.target.files[0];if(file)cropImage(file)};$('#productForm').onsubmit=e=>{e.preventDefault();saveProduct()};if(id)$('#deleteProduct').onclick=()=>{const reason=productDeletionReason(db,id);if(reason)return toast(ui(reason));confirmDialog(ui('刪除商品？'),ui('商品與庫存資料將移除，優惠綁定將同步清理。'),()=>{let next;try{next=deleteSelectedProducts(db,[id])}catch(e){return toast(ui(e.message))}if(persist(next)){delete manualCart[id];render()}})}}

function saveProduct(){const f=new FormData($('#productForm'));const value=n=>String(f.get(n)).trim();const p={sellDisplay:f.get('allowDisplay')==='on',id:editId||uid(),name:value('name'),sku:categorySku(db,value('category'),value('sku')),baseSku:value('sku'),category:value('category'),categories:f.getAll('categories').map(String),price:+value('price'),initial:+value('initial'),offer:value('offer')===''?null:+value('offer'),minQty:+value('minQty'),discountLimit:value('discountLimit')===''?null:+value('discountLimit'),offerName:value('offerName'),image:editingImage,requires:[...document.querySelectorAll('[data-req]:checked')].map(c=>({id:c.dataset.req,qty:+document.querySelector(`[data-reqqty="${c.dataset.req}"]`).value}))};if(p.categories.length&&!p.categories.includes(p.category))return toast(ui('請選擇所屬分類與編號繼承分類'));if(!p.name||!p.baseSku)return toast(ui('名稱與編號不可空白'));if(p.discountLimit!==null&&(!Number.isSafeInteger(p.discountLimit)||p.discountLimit<1))return toast(ui('折扣件數需為正整數或留白'));if(p.offer!==null&&p.offer>p.price)return toast(ui('優惠價不可高於商品定價'));if(p.requires.some(r=>!Number.isInteger(r.qty)||r.qty<1))return toast(ui('綁定件數需為正整數'));const next=structuredClone(productDraft||db);if(p.category)changeCategoryPrefix(next,p.category,$('#existingCategoryId').value.trim());p.sku=categorySku(next,p.category,p.baseSku);try{reserveNumericSku(next,p)}catch(e){return toast(ui(e.message))}if(editId){
 const index=next.products.findIndex(x=>x.id===editId);
 if(next.products[index].saleState)p.saleState=next.products[index].saleState;
 next.products[index]=p;
}else next.products.push(p);if(new Set(next.products.map(p=>p.sku.toLowerCase())).size!==next.products.length)return toast(ui('分類變更後商品編號重複'));syncTransactionSkus(next);if(!validPromotions(next))return toast(ui('商品定價低於已設定的優惠價，請先調整優惠活動'));if(persist(next)){if(manualCart[p.id]>availableStock(db,p))manualCart[p.id]=Math.max(0,availableStock(db,p));closeModal();render();toast(ui('商品已儲存'))}}

function categorySku(data,category,base){return (category&&Object.prototype.hasOwnProperty.call(data.categoryIds||{},category)?data.categoryIds[category]:'')+base}

function updateSkuPreview(){const f=$('#productForm');$('#skuPreview').textContent=ui('完整商品編號：')+($('#existingCategoryId')?.value.trim()??db.categoryIds?.[f.elements.category.value]??'')+f.elements.sku.value.trim()}

function bindProductExtras(){updateSkuPreview();$('#productForm').elements.sku.oninput=updateSkuPreview;$('#productForm').elements.category.onchange=()=>{if(!editId)$('#productForm').elements.sku.value=nextNumericSku(productDraft||db,$('#productForm').elements.category.value);updateSkuPreview()};$('#requirementSearch').oninput=e=>{const q=e.target.value.trim().toLowerCase();let count=0;document.querySelectorAll('.requirement').forEach(row=>{row.hidden=!row.dataset.search.includes(q);if(!row.hidden)count++});$('#requirementEmpty').hidden=count>0}}

function bindProductCategories(){const box=$('#productCategories'),f=$('#productForm');box.onchange=()=>{const previous=f.elements.category.value,selected=[...box.querySelectorAll('input:checked')].map(x=>x.value);f.elements.category.replaceChildren(new Option(ui('不套用分類 ID'),''),...selected.map(c=>new Option(c,c)));f.elements.category.value=selected.includes(previous)?previous:(selected[0]||'');if(previous!==f.elements.category.value)f.elements.category.onchange();else updateSkuPreview()}}
