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
 return Array.from(context.salesBreakdown(data,orders,{chart:'bar',category:cat,ids:new Set(selected)}).rows,p=>[p.id,p.qty]);
}
assert.deepEqual(rows(),[['b',3],['a',3],['c',1],['d',0]]);
assert.deepEqual(rows('Print'),[['b',3],['a',3]]);
assert.deepEqual(rows('Card'),[['a',3]]);
assert.deepEqual(rows('Print',['c','a']),[['a',3],['c',1]]);
assert.deepEqual(rows('Card',[],data.transactions.slice(1)),[['a',1]]);
assert.deepEqual(rows('Card',[],[]),[['a',0]]);
assert.deepEqual(rows('Missing'),[]);
assert.deepEqual(data.products.map(p=>p.id),['a','b','c','d']);
// The all-category ring counts one visible category per product.
const catalog={categories:['Print','Card','Internal'],hiddenCategories:['Internal'],products:[
 {id:'a',category:'Print',categories:['Card','Print','Internal']},
 {id:'b',category:'Internal',categories:['Internal','Card','Print']},
 {id:'c',category:'Internal'},
 {id:'d',category:''},
 {id:'e',category:'Print'}
]};
const sales=[{total:430,items:[
 {id:'a',qty:5,original:100,unit:100,revenue:350},
 {id:'b',qty:3,original:80,unit:0,giftQty:3,revenue:0},
 {id:'c',qty:9,original:80,unit:0,discountQty:9,revenue:0},
 {id:'d',qty:1,original:80,unit:80,revenue:80},
 {id:'e',qty:2,original:80,unit:0,discountQty:2,revenue:0}
]}];
function ring(metric='all',overrides={},orders=sales){
 const result=context.salesBreakdown(catalog,orders,{chart:'ring',category:'',ids:new Set(),metric,...overrides});
 return {grouped:result.grouped,unknown:result.unknown,values:Object.fromEntries(result.rows.map(r=>[r.id??r.name,r.qty]))};
}
assert.deepEqual(ring(),{grouped:true,unknown:0,values:{Print:7,Card:3,無分類:1}});
assert.deepEqual(ring('paid').values,{Print:5,Card:0,無分類:1});
assert.deepEqual(ring('gift'),{grouped:true,unknown:2,values:{Print:0,Card:3,無分類:0}});
assert.deepEqual(ring('revenue').values,{Print:350,Card:0,無分類:80});
assert.deepEqual(ring('all',{},[]).values,{Print:0,Card:0,無分類:0});
assert.deepEqual(ring('all',{category:'Card'}).values,{a:5,b:3});
assert.deepEqual(ring('all',{ids:new Set(['a','c'])}),{grouped:false,unknown:0,values:{a:5,c:9}});
assert.deepEqual(Array.from(context.salesCategoryOptions(catalog)),['Print','Card','Internal','無分類']);
assert.deepEqual(ring('all',{category:'無分類'}).values,{d:1});
assert.deepEqual(catalog.categories,['Print','Card','Internal']);
const print=context.salesBreakdown(catalog,sales,{chart:'ring',category:'',ids:new Set(),metric:'paid'}).rows[0];
assert.deepEqual([print.name,print.units,print.revenue,print.qty],['Print',7,350,5]);
assert.deepEqual([...context.salesTipPosition(389,840,268,240,390,844)],[105,584]);
assert.deepEqual([...context.salesTipPosition(125,123,268,240,390,400)],[10,139]);
context.esc=String;
context.chartSeriesColor=i=>'color'+i;
const arcs=context.salesArcs([{qty:3},{qty:0},{qty:2}],5);
assert.deepEqual([...arcs.matchAll(/data-slice="(\d+)"/g)].map(m=>m[1]),['0','2']);
assert.doesNotMatch(context.salesArcs([{qty:5}],5),/NaN|Infinity/);
assert.equal(context.salesArcs([{qty:0}],0),'');
catalog.hiddenCategories.push('Print','Card','無分類');
assert.deepEqual(ring('gift'),{grouped:true,unknown:0,values:{}});
console.log('PASS: category donut, hidden and overlapping categories, product filters, sales metrics, periods and SKU ties');
