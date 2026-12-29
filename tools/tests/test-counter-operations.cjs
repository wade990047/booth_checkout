const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({structuredClone});
for(const file of ['shared/js/format.js','shared/js/pricing.js','shared/js/storage.js','features/products/product-editor.js','features/backup/backup.js','features/backup/event-store.js','pages/history/history.js','pages/revenue/revenue.js','pages/events/events.js']){
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
}
const data=JSON.parse(fs.readFileSync('data/examples/booth-example.json','utf8'));
data.transactions=[];
const p=data.products.find(p=>p.initial>0);
const date='2026-12-28T08:00:00.000Z',manual={[p.id]:1};
const order={...ctx.priceCart(data,manual),number:1,date,id:'order-1'};
assert.equal(ctx.stock(data,p),p.initial);
data.transactions=[order];
assert.equal(ctx.stock(data,p),p.initial-1);
data.transactions=[];
data.voids=[{order,date,reason:'duplicate'}];
assert.equal(ctx.nextNumber(data),2);
assert.equal(ctx.stock(data,p),p.initial);
assert.equal(ctx.revenueReport(data).totals.revenue,0);
for(const state of ['paused','archived']){
 p.saleState=state;
 assert.equal(ctx.availableStock(data,p),0);
 assert.equal(ctx.clampQuantity(data,p.id,5),0);
 assert.equal(ctx.stockSnapshot(data).get(p.id).remaining,p.initial);
 const roundTrip=ctx.readBook(JSON.parse(JSON.stringify(ctx.packBook(ctx.initialBook(data)))));
 const saved=ctx.selectedEvent(roundTrip).data;
 assert.equal(saved.voids[0].order.total,order.total);
 assert.equal(saved.products.find(x=>x.id===p.id).saleState,state);
}
assert(!ctx.validateData({...data,transactions:[order]}));
assert(!ctx.validateData({...data,voids:[{}]}));
console.log('PASS: void backup, unavailable items, original stock, revenue and numbering');
