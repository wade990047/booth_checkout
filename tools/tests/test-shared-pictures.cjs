const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let stored;
const ctx=vm.createContext({structuredClone,uid:require('node:crypto').randomUUID,
 localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v}},KEY:'isolated'});
for(const f of ['shared/js/format.js','shared/js/pricing.js','shared/js/storage.js',
 'features/backup/event-store.js','features/backup/media.js','features/backup/backup.js',
 'features/products/product-editor.js','pages/events/events.js','pages/history/history.js','pages/revenue/revenue.js']){
 vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
}
const plain=v=>JSON.parse(JSON.stringify(v));
(async()=>{
 const example=JSON.parse(fs.readFileSync('data/examples/booth-example.json','utf8'));
 const {book}=await ctx.readPortableBook(example);
 const first=book.events[0],oldImage=first.data.products[0].image;
 book.events.push({...first,id:'two',name:'Two',data:ctx.copyEventCatalog(first.data)});
 const legacy=plain(ctx.packBook(book));
 const restored=(await ctx.readPortableBook(legacy)).book;
 assert(ctx.saveBook(restored));
 const packed=JSON.parse(stored);
 assert.equal(packed[0],5);
 assert.equal(packed[4].length,6);
 assert.equal(packed[2][0][4][1][0][14],0);
 assert.equal(packed[2][1][4][1][0][14],0);
 assert.deepEqual(plain(await ctx.portableBook(restored)),packed);
 assert.deepEqual(plain(ctx.readBook(packed)),plain(restored));
 const changed=ctx.readBook(packed);
 changed.events[1].data.products[0].image='data:image/png;base64,YQ==';
 const next=plain(await ctx.portableBook(changed));
 assert.equal(next[4].length,7);
 const reread=(await ctx.readPortableBook(next)).book;
 assert.equal(reread.events[0].data.products[0].image,oldImage);
 reread.events.pop();
 assert.equal((await ctx.portableBook(reread))[4].length,6);
 for(const bad of [null,-1,1.1,6,'0',false]){
  const damaged=plain(packed);
  damaged[2][0][4][1][0][14]=bad;
  await assert.rejects(ctx.readPortableBook(damaged));
 }
 assert.equal(stored,JSON.stringify(packed));
 console.log('PASS: shared pictures, legacy import, copy, replacement, cleanup and broken references',
  JSON.stringify(legacy).length,'->',stored.length);
})().catch(e=>{console.error(e);process.exitCode=1});
