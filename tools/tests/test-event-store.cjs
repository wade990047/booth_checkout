const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const ctx=vm.createContext({structuredClone});
for(const file of ['shared/js/format.js','shared/js/pricing.js','shared/js/storage.js','features/products/product-editor.js','features/backup/backup.js','features/backup/event-store.js','pages/history/history.js','pages/revenue/revenue.js','pages/events/events.js']){
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx,{filename:file});
}
const legacy=JSON.parse(fs.readFileSync('data/examples/booth-example.json','utf8'));
const p=legacy.products[0];
p.categories=[p.category,legacy.categories.find(c=>c!==p.category)];
legacy.printCosts={[p.id]:50};
legacy.design={language:'ja',buttons:{checkout:'OK'},icons:{}};
legacy.transactions=[{...ctx.priceCart(legacy,{[p.id]:1},legacy.coupons[0].code),number:1,id:'a',date:'2026-12-21T04:00:00Z',note:'example'}];
const book=ctx.readBook(legacy),first=ctx.selectedEvent(book);
assert.equal(first.name,'初始活動');
assert.equal(first.start,'2026-12-21');
assert.equal(ctx.initialBook().events.length,1);
const {totals,parts}=ctx.eventSummary(first.data);
assert.equal(totals.profit,legacy.transactions[0].total-50);
assert.equal(parts.reduce((sum,b)=>sum+b.qty,0),1);
assert.equal(parts.find(b=>b.name===p.category).revenue,totals.revenue);
book.events.push({...first,id:'new',name:'New',data:ctx.fresh()});
book.active='new';
const packed=JSON.parse(JSON.stringify(ctx.packBook(book)));
assert.equal(packed[0],3);
assert(Array.isArray(packed[2][0][4][1][0]));
const restored=ctx.readBook(packed);
assert.equal(ctx.selectedEvent(restored).data.products.length,0);
const {design,...ledger}=legacy;
assert.deepEqual(JSON.parse(JSON.stringify(restored.events[0].data)),JSON.parse(JSON.stringify(ledger)));
assert.deepEqual(structuredClone(restored.design),design);
assert(restored.events.every(e=>!Object.hasOwn(e.data,'design')));
const old=[2,'new',book.events.map(e=>[e.id,e.name,e.start,e.end,ctx.eventRecord('ledgerV2',e.id==='initial'?legacy:e.data)])];
assert.deepEqual(structuredClone(ctx.readBook(old).design),design);
old[2][1][4]=ctx.eventRecord('ledgerV2',{...ctx.fresh(),design:{brand:'active'}});
const migrated=ctx.readBook(old);
assert.equal(migrated.design.brand,'active');
assert(migrated.events.every(e=>!Object.hasOwn(e.data,'design')));
assert.equal(ctx.readBook(ctx.packBook(migrated)).design.brand,'active');
assert.deepEqual(JSON.parse(JSON.stringify(ctx.packBook(restored))),packed);
for(const damage of [
 b=>b[2].splice(0),b=>b[1]='missing',b=>b[2][1][0]='initial',b=>b[2][0][2]='2025-02-31',
 b=>b[2][0][4][1][0].pop(),b=>b[2][1][4]=b[2][0][4],b=>b[2][0][4][1][0][6]=-20
]){
 const broken=structuredClone(packed);damage(broken);assert.throws(()=>ctx.readBook(broken));
}
console.log('PASS: legacy migration, fixed array round-trip, event totals, duplicate and invalid backups');
