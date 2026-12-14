// shared/js/storage.js

function fresh(){return {version:1,products:[],categories:[],coupons:[],transactions:[]}}

let previewMode=false,storageSnapshot;
function approveSkuChanges(next){
 const old=new Map(db.products.map(p=>[p.id,p]));
 const changed=next.products.filter(p=>old.has(p.id)&&old.get(p.id).sku!==p.sku);
 if(!changed.length)return true;
 const ids=new Set(changed.map(p=>p.id));
 const count=db.transactions.filter(t=>t.items.some(i=>ids.has(i.id))).length;
 return window.confirm([ui('確認變更商品編號？'),...changed.map(p=>p.name+'　'+old.get(p.id).sku+' → '+p.sku),ui('同步更新交易筆數')+' '+count].join('\n'));
}
function persist(next=db,reason="edit"){try{
 normalizeProducts(next);
 if(!approveSkuChanges(next))return false;
 const diff=reason==='edit'&&typeof compareQuote==='function'?compareQuote(next):null;
 if(diff?.changes.length&&!window.confirm([ui('這筆訂單將變更'),...diff.changes,ui('取消可返回修改')].join('\n')))return false;
 if(!previewMode){
  if(storageSnapshot!==undefined&&localStorage.getItem(KEY)!==storageSnapshot){
   window.alert(ui('其他分頁已更新，尚未寫入。請先保留草稿，再關閉編輯或重新整理。'));return false;
  }
  const raw=JSON.stringify(next);localStorage.setItem(KEY,raw);storageSnapshot=raw;
 }
 db=next;if(diff)applyQuote(diff);return true}catch{toast(ui('儲存失敗，空間可能不足。請先匯出備份或減少圖片大小。'));return false}}
