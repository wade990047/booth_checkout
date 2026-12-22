const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const pricing=require('../../shared/js/pricing.js');
const context=vm.createContext({...pricing});
vm.runInContext(fs.readFileSync('pages/history/history.js','utf8'),context);
assert.equal(vm.runInContext('salesView.chart',context),'ring');
const data={products:[
 {id:'a',sku:'P10',name:'Ten',categories:['Print','Card']},
 {id:'b',sku:'P2',name:'Two',category:'Print'},
 {id:'c',sku:'G1',name:'Gift',category:'Gift'},
 {id:'d',sku:'D1',name:'Unused',category:''}
],transactions:[
 {items:[{id:'a',qty:2},{id:'c',qty:1,total:0}]},
 {items:[{id:'a',qty:1},{id:'b',qty:3}]}
]};
function rows(cat='',selected=[],orders=data.transactions){
 return Array.from(context.salesRows(data,orders,cat,new Set(selected)),p=>[p.id,p.qty]);
}
assert.deepEqual(rows(),[['b',3],['a',3],['c',1],['d',0]]);
assert.deepEqual(rows('Print'),[['b',3],['a',3]]);
assert.deepEqual(rows('Card'),[['a',3]]);
assert.deepEqual(rows('Print',['c','a']),[['a',3],['c',1]]);
assert.deepEqual(rows('Card',[],data.transactions.slice(1)),[['a',1]]);
assert.deepEqual(rows('Card',[],[]),[['a',0]]);
assert.deepEqual(rows('Missing'),[]);
assert.deepEqual(data.products.map(p=>p.id),['a','b','c','d']);
console.log('PASS: sales overview categories, gifts, custom comparison, period, zero sales and stable SKU ties');
