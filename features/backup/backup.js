// features/backup/backup.js

function validateData(d){if(!validOperations(d))return false;if(d?.version!==1||!['products','categories','coupons','transactions'].every(k=>Array.isArray(d[k])))return false;const integer=n=>Number.isSafeInteger(n)&&n>=0;if(d.categoryIds!==undefined&&(d.categoryIds===null||typeof d.categoryIds!=='object'||Array.isArray(d.categoryIds)||Object.entries(d.categoryIds).some(([k,v])=>!d.categories.includes(k)||typeof v!=='string'||v.length>30)))return false;if(d.hiddenCategories!==undefined&&(!Array.isArray(d.hiddenCategories)||d.hiddenCategories.some(c=>!d.categories.includes(c))||new Set(d.hiddenCategories).size!==d.hiddenCategories.length))return false;if(d.printCosts!==undefined&&(d.printCosts===null||typeof d.printCosts!=='object'||Array.isArray(d.printCosts)||Object.entries(d.printCosts).some(([id,cost])=>!d.products.some(p=>p.id===id)||!integer(cost))))return false;const ids=new Set();for(const p of d.products){if(typeof p.id!=='string'||ids.has(p.id)||!['name','sku','category'].every(k=>typeof p[k]==='string')||![p.price,p.initial].every(integer)||!(p.offer===null||integer(p.offer)&&p.offer<=p.price)||!Number.isInteger(p.minQty)||p.minQty<1||!Array.isArray(p.requires)||typeof p.image!=='string'||(p.image&&!/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(p.image)))return false;if(p.sellDisplay!==undefined&&typeof p.sellDisplay!=='boolean')return false;if(p.discountLimit!=null&&(!Number.isSafeInteger(p.discountLimit)||p.discountLimit<1))return false;if(p.baseSku!==undefined&&(typeof p.baseSku!=='string'||p.sku!==categorySku(d,p.category,p.baseSku)))return false;if(p.categories!==undefined&&(!Array.isArray(p.categories)||new Set(p.categories).size!==p.categories.length||(p.categories.length?!p.categories.includes(p.category):p.category!=='')||p.categories.some(c=>typeof c!=='string'||!d.categories.includes(c))))return false;ids.add(p.id)}if(new Set(d.products.map(p=>p.sku.toLowerCase())).size!==d.products.length)return false;if(!d.categories.every(c=>typeof c==='string'&&c!=='所有'))return false;for(const p of d.products)if((p.category===''?productCategories(p).length>0:!d.categories.includes(p.category))||p.requires.some(r=>!ids.has(r.id)||r.id===p.id||!Number.isInteger(r.qty)||r.qty<1))return false;for(const c of d.coupons)if(typeof c.code!=='string'||!['fixed','percent'].includes(c.type)||!integer(c.value)||c.type==='percent'&&c.value>100)return false;const nums=new Set();for(const t of d.transactions){if((t.received!==undefined||t.change!==undefined)&&(!integer(t.received)||!integer(t.change)||t.received<t.total||t.change!==t.received-t.total))return false;if(t.note!==undefined&&(typeof t.note!=='string'||t.note.length>2000))return false;if(!integer(t.number)||t.number<1||nums.has(t.number)||!Number.isFinite(Date.parse(t.date))||!integer(t.total)||!Array.isArray(t.items)||!Array.isArray(t.offers))return false;if(t.items.some(i=>i.revenue!==undefined)&&(!t.items.every(i=>integer(i.revenue)&&i.revenue<=i.total&&integer(i.orderShare)&&integer(i.couponShare)&&i.revenue+i.orderShare+i.couponShare===i.total)||t.items.reduce((s,i)=>s+i.revenue,0)!==t.total))return false;nums.add(t.number);if(t.items.some(i=>(i.giftQty!==undefined&&(!integer(i.giftQty)||i.giftQty>i.qty))||!ids.has(i.id)||!Number.isInteger(i.qty)||i.qty<1||![i.unit,i.original,i.total].every(integer)||!validItemTotal(i)))return false}return validPromotions(d)&&d.products.every(p=>stock(d,p)>=-1)}

function importData(droppedFile){
 if(previewMode)return toast(ui('請先結束試用'));
 if(hasUnsavedPageChanges())return toast(ui('請先儲存修改'));
 const input=document.createElement('input');
 input.type='file';input.accept='.json,.gz,application/json,application/gzip,application/x-gzip';
 const snapshot=storageSnapshot;
 const processFile=async file=>{
  if(!file)return;
  try{
   const {book,assets}=await readPortableBook(await decodeBackupFile(file));
   const compare=key=>backupCount(eventBook,key)+' → '+backupCount(book,key);
   if(snapshot!==storageSnapshot||previewMode||hasUnsavedPageChanges()||$('#modal').open){
    return toast(ui('資料已變動，請重新確認'));
   }
   const summary=[ui('將取代全部活動並清空購物袋，請先匯出備份。'),
    ui('活動數量')+' '+eventBook.events.length+' → '+book.events.length,
    ui('目前記帳場次')+' · '+esc(eventName(selectedEvent(book))),
    ui('商品總數')+' '+compare('products'),ui('交易筆數')+' '+compare('transactions'),
    ui('活動橫幅')+' '+bannerKeys(eventBook).size+' → '+assets.size];
   const steps=$('.backup-steps');
   steps?.classList.add('checking');
   $('#modal').addEventListener('close',()=>steps?.classList.remove('checking'),{once:true});
   confirmDialog(ui('匯入備份？'),summary.join('<br>'),async()=>{
    const cartState=()=>JSON.stringify([manualCart,orderNote,code,reviewCart]);
    const approved=cartState();
    const unchanged=()=>!previewMode&&!hasUnsavedPageChanges()&&cartState()===approved;
    if(await commitMediaBook(book,assets,snapshot,unchanged)){
     resetEventView();render();$('.backup-steps')?.classList.add('restored');toast(ui('備份已匯入'));
    }
   });
  }catch{toast(ui('備份格式或資料不正確，未變更目前資料'))}
 };
 if(droppedFile)return processFile(droppedFile);
 input.onchange=()=>processFile(input.files[0]);
 input.click();
}

function validOperations(d){
 if(!Array.isArray(d?.products)||!Array.isArray(d.transactions))return false;
 if(d.products.some(p=>p?.saleState!==undefined&&!['archived','paused'].includes(p.saleState)))return false;
 const validAmount=x=>Number.isSafeInteger(x)&&x>=0;
 const text=x=>typeof x==='string';
 const date=x=>text(x)&&Number.isFinite(Date.parse(x));
 const numbers=new Set(d.transactions.map(t=>t?.number));
 if(d.voids!==undefined){
  if(!Array.isArray(d.voids))return false;
  for(const v of d.voids){
   const t=v?.order;
   if(!date(v?.date)||!text(v.reason)||!v.reason.trim()||!t||!validAmount(t.number)||!t.number||numbers.has(t.number)||!date(t.date)||!validAmount(t.total)||!Array.isArray(t.offers)||!t.offers.every(o=>validAmount(o?.saving))||!Array.isArray(t.items)||!t.items.length||!t.items.every(i=>text(i?.sku)&&text(i.name)&&[i.qty,i.original,i.unit,i.total].every(validAmount)))return false;
   numbers.add(t.number);
  }
 }
 return true;
}
