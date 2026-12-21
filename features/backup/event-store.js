// v3: [3, active id, [[id, name, start, end, ledger], ...], shared design entries]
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
function eventRecord(type,row,decode=false){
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
  if(Object.hasOwn(eventFields,k))v=v.map(x=>eventRecord(k,x,decode));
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
function packBook(book){
 return [3,book.active,book.events.map(e=>[e.id,e.name,e.start,e.end,eventRecord('ledger',e.data)]),Object.entries(book.design||{})];
}
function validEventDay(s){
 return typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
}
function readBook(value){
 if(!Array.isArray(value)){
  if(!validateData(value))throw Error('Invalid legacy data');
  return initialBook(normalizeProducts(value));
 }
 const legacy=value[0]===2&&value.length===3;
 if(!legacy&&(value[0]!==3||value.length!==4||!Array.isArray(value[3])||value[3].some(pair=>!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string')))throw Error('Invalid shared design');
 if(!Array.isArray(value[2]))throw Error('Invalid format');
 const ids=new Set(),names=new Set(),ledgers=new Set();
 const events=value[2].map(row=>{
  if(!Array.isArray(row)||row.length!==5)throw Error('Invalid event');
  const [id,name,start,end,ledger]=row;
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>60||names.has(name.trim())||!validEventDay(start)||!validEventDay(end)||start>end)throw Error('Invalid event');
  ids.add(id);names.add(name.trim());
  const data=eventRecord(legacy?'ledgerV2':'ledger',ledger,true);
  if(!legacy&&Object.hasOwn(data,'design'))throw Error('Unexpected event design');
  if(!validateData(data))throw Error('Invalid ledger');
  if(data.products.length||data.transactions.length){
   const signature=JSON.stringify(ledger);
   if(ledgers.has(signature))throw Error('Duplicate ledger');
   ledgers.add(signature);
  }
  return {id,name,start,end,data:normalizeProducts(data)};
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
  const raw=JSON.stringify(packBook(book));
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
