const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({structuredClone,Blob,Response,CompressionStream,DecompressionStream,TransformStream});
for(const file of ['shared/js/format.js','shared/js/pricing.js','shared/js/storage.js','features/products/product-editor.js','features/backup/backup.js','features/backup/event-store.js','features/backup/media.js','pages/history/history.js','pages/revenue/revenue.js']){
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
}
async function test(){
 const d=ctx.fresh();
 d.categories=['cards','other'];
 d.products=['A','B','C','D','E'].map((id,i)=>({id,name:id,sku:id,price:250,initial:10,category:i===4?'other':'cards',image:'',offer:null,minQty:1,requires:[]}));
 for(const type of ['order_category','order_all']){
  d.promotions=[{type,id:'discount',name:'sale',threshold:500,amount:100,category:'cards',excludedProductIds:['C']}];
  const quote=ctx.priceCart(d,{A:1,B:1,C:1,E:1});
  const ids=type==='order_all'?['A','B','E']:['A','B'];
  assert.deepEqual([...quote.offers[0].productIds],ids);
  const t={...quote,id:'test',date:new Date().toISOString(),number:1,note:'備註'};
  t.offers[0].productIds.push('D');
  for(const item of t.items)delete item.revenue;
  d.transactions=[t];
  d.voids=[{order:{...t,number:2},reason:'test',date:t.date}];
  d.promotions=[];
  const before=ctx.allocateTransactionRevenue(t,d);
  const payload=ctx.packSharedBook(ctx.initialBook(d));
  for(const gzip of [false,true]){
   const file=await ctx.encodeBackupFile(payload,gzip);
   const book=ctx.readBook(await ctx.decodeBackupFile(file));
   const data=ctx.selectedEvent(book).data;
   for(const sale of [data.transactions[0],data.voids[0].order]){
    assert.deepEqual([...sale.offers[0].productIds],ids);
    assert.deepEqual(structuredClone(ctx.allocateTransactionRevenue(sale,data)),structuredClone(before));
   }
   if(gzip)await assert.rejects(ctx.decodeBackupFile(file.slice(0,-5)));
  }
 }
 console.log('PASS: compact historical order scopes, exclusions, voids, revenue and JSON/GZIP integrity');
}
test().catch(e=>{console.error(e);process.exitCode=1});
