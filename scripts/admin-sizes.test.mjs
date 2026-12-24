import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const html=readFileSync(new URL('../admin.html',import.meta.url),'utf8');
const worker=readFileSync(new URL('../worker/r2-worker.js',import.meta.url),'utf8');
const between=(text,from,to)=>text.slice(text.indexOf(from),text.indexOf(to,text.indexOf(from)));
const plain=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));

function admin(name,cats){
  const nodes={aName:{value:name},addSizes:{},addSizesHint:{}};
  const ctx=vm.createContext({selectedCats:cats,selectedDelivery:[],document:{getElementById:id=>nodes[id],querySelector:()=>null}});
  vm.runInContext(between(html,'// SIZES. Values','function loadCustomCategories'),ctx);
  ctx.refreshAddSizes();
  return {nodes,run:code=>plain(vm.runInContext(code,ctx))};
}
const workerCtx=vm.createContext({__name:()=>{},__name2:()=>{}});
vm.runInContext(between(worker,'function startingStockPlan(','async function ensureUnlimitedStandardVariants('),workerCtx);
vm.runInContext(between(worker,'function slugify(','function numericShopifyVariantId('),workerCtx);
const plan=(name,cats,sizes)=>plain(workerCtx.buildProductVariantPlan(workerCtx.normalizeStoredProduct(
  {id:200,name,price:'69.99',category:cats.join(',')||'Footwear',images:['a.jpg'],...(sizes?{sizes}:{})}),{}));

test('suggested sizes match what the worker would have created',()=>{
  for(const [name,cats] of [['Mid - Grey',['Footwear']],['Mid - Grey',[]],['Tech',['Hoodies']],['Down',['Jackets','Winter']],['Duffle',['Accessories']],['B22 White',['Best Sellers']]])
    assert.deepEqual(admin(name,cats).run('selectedSizes'),plan(name,cats).sizes,name+' '+cats);
});
test('chosen sizes are the only Shopify variants created',()=>{
  const a=admin('Mid - Grey',['Footwear']);
  for(const size of ['UK 5','UK 6','UK 11','UK 12'])a.run(`toggleAddSize('${size}')`);
  const sizes=a.run('selectedSizes');
  assert.deepEqual(sizes,['UK 7','UK 8','UK 9','UK 10']);
  const result=plan('Mid - Grey',['Footwear'],sizes);
  assert.deepEqual(result.sizes,sizes);assert.equal(result.variants.length,4);
});
test('a manual choice survives category changes, and groups never mix',()=>{
  const a=admin('Tech',['Hoodies']);
  a.run(`toggleAddSize('UK 13')`);assert.deepEqual(a.run('selectedSizes'),['UK 13']);
  a.run(`selectedCats=['Jackets'];refreshAddSizes()`);assert.deepEqual(a.run('selectedSizes'),['UK 13']);
});
test('publishing is stopped for no sizes and for clothing sizes on footwear',()=>{
  const a=admin('Mid - Grey',['Footwear']);
  assert.equal(a.run('addSizesProblem()'),'');
  a.run(`toggleAddSize('M')`);assert.match(a.run('addSizesProblem()'),/footwear/);
  a.run(`toggleAddSize('M')`);assert.match(a.run('addSizesProblem()'),/at least one size/);
});

test('each size gets its own next-day quantity and 7-14 day stays unlimited',()=>{
  const {variants}=plan('Mid - Grey',['Footwear'],['UK 7','UK 8','UK 9']);
  const raw={delivery:'Next Day,7-14 Days',initialShopifyQuantity:0,initialShopifyQuantities:{'UK 7':3,'UK 8':0,'UK 9':1}};
  const stock=workerCtx.startingStockPlan(raw);
  assert.equal(stock.separate,true);
  const fast=plain(workerCtx.initialVariantInventory(variants,stock,'esntls-fast-200','loc',true));
  assert.deepEqual(fast.map(v=>v.inventoryQuantities[0].quantity),[3,0,1]);
  assert.ok(fast.every(v=>v.inventoryPolicy==='DENY'&&v.inventoryItem.tracked&&v.inventoryItem.sku.startsWith('ESNTLS-200-FAST-')));
  const standard=plain(workerCtx.initialVariantInventory(variants,null,'','loc',true));
  assert.ok(standard.every(v=>v.inventoryPolicy==='CONTINUE'&&v.inventoryItem.tracked===false));
});
test('next-day only, colours, the old single quantity and bad quantities',()=>{
  const {variants}=plain(workerCtx.buildProductVariantPlan({id:200,title:'Tech',categories:['Hoodies'],sizes:['S','M'],variationName:'Colour',variationValues:['Black','Grey'],price:'50.00'},{}));
  const quantities=raw=>plain(workerCtx.initialVariantInventory(variants,workerCtx.startingStockPlan({delivery:'Next Day',...raw}),'','loc')).map(v=>v.inventoryQuantities[0].quantity);
  assert.deepEqual(quantities({initialShopifyQuantities:{S:2,M:5}}),[2,2,5,5]);
  assert.deepEqual(quantities({initialShopifyQuantity:4}),[4,4,4,4]);
  assert.equal(workerCtx.startingStockPlan({delivery:'7-14 Days',initialShopifyQuantities:{S:2}}),null);
  for(const bad of [-1,1.5,'2'])assert.throws(()=>workerCtx.startingStockPlan({delivery:'Next Day',initialShopifyQuantities:{S:bad}}),/whole number/);
});
