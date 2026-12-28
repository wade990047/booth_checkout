const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const paper={id:'p',sku:'A001',name:'紙品 <春>',image:'paper.png',price:60,initial:2,sellDisplay:true,category:'紙品'};
const bag={id:'b',sku:'B002',name:'Bag',image:'bag.png',price:1234567,initial:0,sellDisplay:false,category:'布品'};
let oldCards=[];
const ctx=vm.createContext({
 ...require('../../shared/js/pricing.js'),innerWidth:390,lastSale:null,designDraft:null,
 sharedDesign:()=>({language:'zh-Hant'}),document:{querySelectorAll:()=>oldCards}
});
for(const file of ['shared/js/state.js','shared/js/i18n.js','features/cart/cart.js','pages/shop/shop.js']){
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
}
ctx.trial={products:[paper,bag],categories:['紙品','布品'],transactions:[],coupons:[]};
vm.runInContext('db=trial',ctx);
function render(qty,category='所有'){
 ctx.count=qty;
 ctx.filter=category;
 const html=vm.runInContext('category=filter;cart=count?{p:count}:{};shopHTML()',ctx);
 oldCards=Array.from(html.matchAll(/<article [^>]*data-qty="(\d+)"[^>]*>\s*<button class="photo" data-add="([^"]+)"/g),
  ([,qty,add])=>({dataset:{qty},querySelector:()=>({dataset:{add}})}));
 return html;
}
const first=render(0);
assert.doesNotMatch(first,/data-motion/);
assert.match(first,/紙品 &lt;春&gt;/);
assert.match(first,/<span class="price">NT\$ 60<\/span>/);
assert.match(first,/<span class="price long-price">NT\$ 1,234,567<\/span>/);
assert.match(first,/data-add="b" disabled/);
assert.match(render(1),/data-motion="added"/);
assert.match(render(2),/data-motion="more"/);
assert.doesNotMatch(render(2,'紙品'),/data-motion/);
assert.doesNotMatch(render(2,'布品'),/data-motion|data-add="p"/);
assert.doesNotMatch(render(2),/data-motion/);
const display=render(3);
assert.match(display,/拿桌上展示品/);
assert.match(display,/data-add="p" aria-label="增加數量" disabled/);
assert.match(render(1),/data-motion="less"/);
assert.match(render(0),/data-motion="removed"/);
assert.doesNotMatch(render(0),/data-motion|data-quantity/);
console.log('PASS: product card motion, category changes, escaped names, prices and stock states');
