// v3: [3, active id, [[id, name, start, end, ledger], ...], shared design entries]
// v4 adds optional event metadata after each ledger. Media bytes travel only in portable backups.
// Row order is part of the file format. A final list preserves extension fields.
const eventFields={
 ledgerV2:'version products categories coupons transactions promotions categoryIds hiddenCategories printCosts design',
 ledger:'version products categories coupons transactions promotions categoryIds hiddenCategories printCosts',
 products:'id sku baseSku name category categories price initial sellDisplay offer minQty discountLimit offerName requires image',
 coupons:'code type value',
 transactions:'id number date note items offers original itemSubtotal orderDiscount subtotal discount total coupon',
 items:'id sku name qty original unit discountQty regularQty total orderShare couponShare revenue',
 offers:'id name saving qty scope productIds',
 promotions:'id name type productId minQty offer discountLimit requires scope productIds nth category rate threshold amount excludedProductIds',
 requires:'id qty'
};
for(const key of Object.keys(eventFields))eventFields[key]=eventFields[key].split(' ');
function eventRecord(type,row,decode=false,pictures=null){
 const keys=eventFields[type];
 if(decode&&(!Array.isArray(row)||row.length!==keys.length+2||!Number.isSafeInteger(row.at(-2))||row.at(-2)<0||row.at(-2)>=2**keys.length||!Array.isArray(row.at(-1))))throw Error('Invalid row');
 let nullMask=decode?row.at(-2):0;
 const output=decode?{}:[],extra=decode?row.at(-1):Object.entries(row).filter(([k])=>!keys.includes(k));
 for(const [i,k] of keys.entries()){
  let v=decode?row[i]:row[k];
  // Keep explicit null values distinct from absent optional fields.
  if(v==null){
   if(!decode){output.push(null);if(v===null)nullMask|=1<<i}
   else if(nullMask&(1<<i))output[k]=null;
   continue;
  }
  if(type==='products'&&k==='image'&&pictures&&v!==''){
   if(decode){
    if(!Number.isSafeInteger(v)||v<0||v>=pictures.length)throw Error('Missing product image');
    v=pictures[v];
   }else{
    if(!pictures.has(v))pictures.set(v,pictures.size);
    v=pictures.get(v);
   }
  }
  else if(Object.hasOwn(eventFields,k))v=v.map(x=>eventRecord(k,x,decode,pictures));
  else if(k==='coupon'&&typeof v==='object')v=eventRecord('coupons',v,decode);
  else if(['categoryIds','printCosts','design'].includes(k))v=decode?Object.fromEntries(v):Object.entries(v);
  if(decode)output[k]=v;else output.push(v);
 }
 if(!decode)return [...output,nullMask,extra];
 for(const pair of extra){
  if(!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||keys.includes(pair[0])||['__proto__','constructor','prototype'].includes(pair[0]))throw Error('Invalid field');
  output[pair[0]]=pair[1];
 }
 return output;
}
function initialBook(data=fresh()){
 const days=data.transactions.map(t=>localDay(t.date)).sort(),start=days[0]||localDay(new Date());
 const {design={},...ledger}=data;
 return {active:'initial',design,events:[{id:'initial',name:'初始活動',start,end:days.at(-1)||start,data:ledger}]};
}
function selectedEvent(book){return book.events.find(e=>e.id===book.active)}
// Keep v3 byte-compatible for books without event metadata. v4 adds a sixth column.
function packBook(book,pictures=null){
 const version=book.events.some(e=>e.info)?4:3;
 const events=book.events.map(e=>{
  const row=[e.id,e.name,e.start,e.end,eventRecord('ledger',e.data,false,pictures)];
  if(version===4)row.push(e.info||{});
  return row;
 });
 return [version,book.active,events,Object.entries(book.design||{})];
}
// v5: [5, active, events, design, productImages]. Image IDs are local to
// this snapshot. Building only from live products drops unused images atomically.
function packSharedBook(book){
 const pictures=new Map(),ledger=packBook(book,pictures);
 if(pictures.size){
  ledger[0]=5;
  ledger.push([...pictures.keys()]);
 }
 return ledger;
}
function eventInfo(info){
 if(!info||typeof info!=='object'||Array.isArray(info))throw Error('Invalid event metadata');
 const result={};
 for(const [key,value] of Object.entries(info)){
  const limit={venue:100,booth:40,note:600,banner:80}[key];
  if(!Number.isInteger(limit)||typeof value!=='string'||value.length>limit||
   (key==='banner'&&!/^[a-zA-Z0-9_-]+$/.test(value)))throw Error('Invalid event field');
  if(value)result[key]=value;
 }
 return result;
}
function validEventDay(s){
 return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
}
// Preserve the original eligibility snapshot, including exclusions and deleted rules.
function compactSavedOrders(data){
 function compact(t){
  if(!t.items.every(i=>typeof i.id==='string'))return;
  for(const o of t.offers||[]){
   if(o.scope!=='order'||!Array.isArray(o.productIds))continue;
   const bought=new Set(t.items.map(i=>i.id));
   o.productIds=o.productIds.filter(id=>bought.has(id));
  }
 }
 data.transactions.forEach(compact);
 for(const v of data.voids||[])compact(v.order);
 return data;
}
function readBook(value){
 if(!Array.isArray(value)){
  if(!validateData(value))throw Error('Invalid legacy data');
  return initialBook(compactSavedOrders(normalizeProducts(value)));
 }
 const legacy=value[0]===2&&value.length===3,shared=value[0]===5;
 if(!legacy&&(![3,4,5].includes(value[0])||value.length!==(shared?5:4)||!Array.isArray(value[3])||value[3].some(pair=>!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string')))throw Error('Invalid shared design');
 const pictures=shared?value[4]:null;
 if(shared&&(!Array.isArray(pictures)||pictures.some(src=>typeof src!=='string'||!/^data:image\/(png|jpeg|webp|svg\+xml)[;,]/.test(src))))throw Error('Invalid product image table');
 if(!Array.isArray(value[2]))throw Error('Invalid format');
 const ids=new Set(),names=new Set(),ledgers=new Set();
 const events=value[2].map(row=>{
  if(!Array.isArray(row)||(shared?![5,6].includes(row.length):row.length!==(value[0]===4?6:5)))throw Error('Invalid event');
  const [id,name,start,end,ledger]=row;
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>60||names.has(name.trim())||!validEventDay(start)||!validEventDay(end)||start>end)throw Error('Invalid event');
  ids.add(id);names.add(name.trim());
  const data=eventRecord(legacy?'ledgerV2':'ledger',ledger,true,pictures);
  if(!legacy&&Object.hasOwn(data,'design'))throw Error('Unexpected event design');
  if(!validateData(data))throw Error('Invalid ledger');
  if(data.products.length||data.transactions.length){
   const signature=JSON.stringify(ledger);
   if(ledgers.has(signature))throw Error('Duplicate ledger');
   ledgers.add(signature);
  }
  const event={id,name,start,end,data:compactSavedOrders(normalizeProducts(data))};
  if(row.length===6)event.info=eventInfo(row[5]);
  return event;
 });
 if(!ids.has(value[1]))throw Error('Unknown event');
 const book={active:value[1],events};
 if(legacy){
  // Prefer the active event. A newly created blank event may have no saved design.
  const saved=[selectedEvent(book),...events].find(e=>e.data.design&&Object.keys(e.data.design).length);
  book.design=saved?.data.design||{};
  for(const e of events)delete e.data.design;
 }else book.design=Object.fromEntries(value[3]);
 return book;
}
let eventBook,bookReadFailed=false;
function saveBook(book){
 if(bookReadFailed||previewMode||!selectedEvent(book))return false;
 try{
  if(localStorage.getItem(KEY)!==storageSnapshot){
   window.alert(ui('其他分頁已更新，尚未寫入。請先保留草稿，再關閉編輯或重新整理。'));return false;
  }
  const raw=JSON.stringify(packSharedBook(book));
  localStorage.setItem(KEY,raw);
  storageSnapshot=raw;eventBook=book;db=selectedEvent(book).data;
  return true;
 }catch{toast(ui('儲存失敗，空間可能不足。請先匯出備份或減少圖片大小。'));return false}
}
function withLedger(data){
 return {...eventBook,events:eventBook.events.map(e=>e.id===eventBook.active?{...e,data}:e)};
}

function sharedDesign(){
 return (previewMode?db.design:eventBook?.design)||{};
}
function saveSharedDesign(design){
 if(previewMode){db.design=design;return true}
 return saveBook({...eventBook,design});
}
