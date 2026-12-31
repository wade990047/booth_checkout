const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ctx=vm.createContext({structuredClone});
for(const file of [
 'shared/js/format.js','shared/js/pricing.js','shared/js/storage.js',
 'features/products/product-editor.js','features/backup/backup.js',
 'features/backup/event-store.js','features/backup/media.js',
 'pages/history/history.js','pages/revenue/revenue.js',
 'pages/promotions/promotions.js','pages/events/events.js'
])vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});

const sample=JSON.parse(fs.readFileSync('data/examples/booth-example.json','utf8'));
const book=ctx.readBook(sample);
const roundTrip=b=>ctx.readBook(JSON.parse(JSON.stringify(ctx.packBook(b))));
assert.equal(ctx.localDay('2026-12-25T16:01:00Z'),'2026-12-26');
assert.equal(ctx.packBook(book)[0],3);
const first=ctx.selectedEvent(book);
first.info={venue:'高雄',booth:'A05',note:'第二天',banner:'cover_1'};
assert.equal(ctx.packBook(book)[0],4);
assert.deepEqual(structuredClone(ctx.selectedEvent(roundTrip(book)).info),first.info);
assert.throws(()=>ctx.eventInfo({banner:'image.png'}));
assert.throws(()=>ctx.eventInfo({note:'x'.repeat(601)}));
assert.throws(()=>ctx.eventInfo({unknown:'field'}));
const second={...first,id:'b',name:'第二場',data:ctx.fresh()};
book.events.push(second);
ctx.fixture=book;
vm.runInContext('eventBook=fixture',ctx);
vm.runInContext("previewEventId='b'",ctx);
assert.equal(ctx.reportEvent(),second);
assert.equal(ctx.selectedEvent(book),first);
assert.equal(ctx.bannerKeys(book).size,1);
vm.runInContext("previewEventId='deleted'",ctx);
assert.equal(ctx.reportEvent(),first);

const product=(id,category,price,initial)=>({
 id,sku:id,name:id,price,initial,category,categories:[category],
 minQty:1,offer:null,requires:[],image:''
});
const data={...ctx.fresh(),categories:['紙品','贈品'],
 products:[product('p','紙品',60,5),product('g','贈品',20,2)],
 promotions:[{type:'category',id:'free',name:'滿額贈',category:'紙品',productId:'g',threshold:120}],
 coupons:[{code:'TEST',type:'percent',value:10}]
};
const manual={p:2},original=JSON.stringify(data);
const {quote}=ctx.simulateOffers(data,manual,'test');
assert.equal(quote.total,108);
assert.equal(JSON.stringify(data),original);
assert.deepEqual(manual,{p:2});
assert.equal(quote.items.find(i=>i.id==='g').giftQty,1);
assert.equal(ctx.salesValue({unit:0,discountQty:1},'gift'),null);
for(const [metric,expected] of Object.entries({all:3,paid:2,gift:1,revenue:108})){
 const {rows}=ctx.salesBreakdown(data,[quote],{chart:'bar',ids:new Set(),metric});
 assert.equal(rows.reduce((n,r)=>n+r.qty,0),expected);
}
data.transactions=[{...quote,number:1,id:'sale',date:'2026-12-26T03:00:00Z'}];
first.data=data;
const saved=ctx.selectedEvent(roundTrip(book)).data;
assert.equal(saved.transactions[0].items.find(i=>i.id==='g').giftQty,1);
data.products[0].initial=1;
data.products[1].sellDisplay=false;
const stock=ctx.stockSnapshot(data);
assert.equal(stock.get('p').remaining,-1);
for(const p of data.products){
 assert.equal(stock.get(p.id).sold,ctx.sold(data,p.id));
 assert.equal(stock.get(p.id).available,ctx.availableStock(data,p));
}
(async()=>{
 await assert.rejects(ctx.readPortableBook(ctx.packBook(book)),/Missing images/);
 await assert.rejects(ctx.readPortableBook({format:'little-booth-backup-4',ledger:ctx.packBook(book),assets:[['cover_1','bad']]}),/Invalid banner/);
 console.log('PASS: event preview, metadata, missing media, simulator, sales metrics and stock snapshot');
})().catch(error=>{console.error(error);process.exitCode=1});
