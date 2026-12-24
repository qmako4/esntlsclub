import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../worker/r2-worker.js',import.meta.url),'utf8');
const {default:worker}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

const LOCATION='gid://shopify/Location/94012604666';
const PROFILES={next:'120193614074',standard:'120194040058'};
const UK=['UK 6','UK 7','UK 8'];
let nextId=1000;
const variant=(size,options={})=>({id:'gid://shopify/ProductVariant/'+nextId++,item:'gid://shopify/InventoryItem/'+nextId++,options:{Size:size},sku:'ESNTLS-37-'+size.replace(' ',''),price:'39.99',policy:'CONTINUE',tracked:false,quantity:0,profile:'general',...options});
const blank=(options={})=>({id:'gid://shopify/Product/'+nextId++,handle:'blank-item-037',title:'Black Slides',status:'DRAFT',publishedAt:null,image:'https://cdn.example/blank.png',variants:UK.map(size=>variant(size)),...options});
const fast=(quantities)=>({id:'gid://shopify/Product/'+nextId++,handle:'esntls-fast-37',title:'Black Slides · Fast UK delivery',status:'ACTIVE',publishedAt:'2026-01-01',image:'x',variants:Object.entries(quantities).map(([size,quantity])=>variant(size,{policy:'DENY',tracked:true,quantity,sku:'ESNTLS-037-FAST-'+size.replace(' ',''),profile:PROFILES.next}))});

// A small in-memory Shopify that answers only the operations this flow sends.
function shop(products,catalogue={}){
  const calls=[];
  let list=[{id:37,name:'Black Slides',price:'£39.99',category:'Footwear',delivery:'7-12 Days',sizes:UK,images:['https://esntlsclub.com/media/a.jpg'],link:'https://shop.myshopify.com/products/blank-item-037',...catalogue}];
  const all=()=>products.flatMap(p=>p.variants);
  const node=v=>({id:v.id,title:Object.values(v.options).join(' / '),sku:v.sku,price:v.price,inventoryPolicy:v.policy,inventoryQuantity:v.quantity,deliveryProfile:{id:'gid://shopify/DeliveryProfile/'+v.profile},selectedOptions:Object.entries(v.options).map(([name,value])=>({name,value})),inventoryItem:{id:v.item,tracked:v.tracked,inventoryLevel:{quantities:[{quantity:v.quantity}]}}});
  const view=p=>p&&{id:p.id,title:p.title,handle:p.handle,status:p.status,publishedAt:p.publishedAt,featuredMedia:p.image?{preview:{image:{url:p.image}}}:null,variants:{nodes:p.variants.map(node),pageInfo:{hasNextPage:false}}};
  const find=id=>products.find(p=>p.id===id||p.handle===id);
  function graphql(query,v){
    const has=text=>query.includes(text);
    if(has('productByIdentifier'))return {productByIdentifier:view(find(v.identifier.handle||v.identifier.id))||null};
    if(has('productSet(')){
      calls.push('create '+v.input.handle);
      const p={id:'gid://shopify/Product/'+nextId++,handle:v.input.handle,title:v.input.title,status:v.input.status,publishedAt:null,image:null,variants:v.input.variants.map(x=>variant('',{options:Object.fromEntries(x.optionValues.map(o=>[o.optionName,o.name])),sku:x.inventoryItem.sku,price:x.price,policy:x.inventoryPolicy,tracked:x.inventoryItem.tracked,quantity:x.inventoryQuantities[0].quantity}))};
      products.push(p);return {productSet:{product:view(p),userErrors:[]}};
    }
    if(has('inventorySetQuantities')){
      assert.match(query,/@idempotent/);assert.ok(v.key);
      for(const q of v.input.quantities){const x=all().find(y=>y.item===q.inventoryItemId);assert.equal(q.locationId,LOCATION);
        if(x.quantity!==q.changeFromQuantity)return {inventorySetQuantities:{userErrors:[{message:'stale'}]}};}
      for(const q of v.input.quantities){all().find(y=>y.item===q.inventoryItemId).quantity=q.quantity}
      calls.push('set '+v.input.quantities.length);return {inventorySetQuantities:{userErrors:[]}};
    }
    if(has('productVariantsBulkCreate')){
      const p=find(v.productId);calls.push('add sizes');
      p.variants.push(...v.variants.map(x=>variant(x.optionValues[0].name,{sku:x.inventoryItem.sku,price:x.price,policy:x.inventoryPolicy,tracked:x.inventoryItem.tracked,quantity:x.inventoryQuantities[0].availableQuantity})));
      return {productVariantsBulkCreate:{userErrors:[]}};
    }
    if(has('productVariantsBulkUpdate')){
      for(const x of v.variants){const y=all().find(z=>z.id===x.id);if(x.price)y.price=x.price;if(x.inventoryPolicy)y.policy=x.inventoryPolicy;if(x.inventoryItem)y.tracked=x.inventoryItem.tracked}
      return {productVariantsBulkUpdate:{productVariants:v.variants,userErrors:[]}};
    }
    if(has('deliveryProfileUpdate')){
      for(const id of v.profile.variantsToAssociate||[])all().find(x=>x.id===id).profile=v.id.split('/').pop();
      for(const id of v.profile.variantsToDissociate||[])all().find(x=>x.id===id).profile='general';
      return {deliveryProfileUpdate:{userErrors:[]}};
    }
    if(has('publications'))return {publications:{nodes:[{id:'pub',name:'Online Store'}]}};
    if(has('publishablePublish')){find(v.id).publishedAt='now';return {publishablePublish:{publishable:{},userErrors:[]}}}
    if(has('productUpdate')){const p=find(v.product.id);if(v.product.status)p.status=v.product.status;if(v.media)p.image=v.media[0].originalSource;return {productUpdate:{product:view(p),userErrors:[]}}}
    if(has('ProductVariantsForPriceSync'))return {product:view(find(v.id))};
    throw new Error('Unexpected query '+query.slice(0,80));
  }
  const env={ADMIN_SECRET:'s',SHOPIFY_STORE_DOMAIN:'shop.myshopify.com',SHOPIFY_ADMIN_ACCESS_TOKEN:'t',BUCKET:{
    get:async()=>({etag:'1',text:async()=>JSON.stringify(list),json:async()=>JSON.parse(JSON.stringify(list))}),
    put:async(key,body)=>{list=JSON.parse(body);return {}}}};
  const call=async(path,body)=>{
    const original=globalThis.fetch;
    globalThis.fetch=async(url,init)=>{assert.match(String(url),/graphql\.json$/);const {query,variables}=JSON.parse(init.body);return Response.json({data:graphql(query,variables)})};
    try{
      const response=await worker.fetch(new Request('https://w.dev/'+path,{method:body?'POST':'GET',headers:{'X-Admin-Secret':'s'},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(){}});
      return {status:response.status,...await response.json()};
    }finally{globalThis.fetch=original}
  };
  const save=(delivery,rows=[],more={})=>call('product-stock',{productId:list[0].id,delivery,price:'£39.99',rows,...more});
  return {products,calls,call,save,find,item:()=>list[0],stock:handle=>Object.fromEntries(find(handle).variants.map(v=>[Object.values(v.options).join(' / '),v.quantity]))};
}
const row=(label,quantity,was=0)=>({label,quantity,was});

test('an older product gets next-day stock and unlimited 7-14 day sizes in one save',async()=>{
  const s=shop([blank()]);
  const read=await s.call('product-stock/37');
  assert.equal(read.hasNextDay,false);assert.deepEqual(read.rows,UK.map(label=>({label,quantity:0})));
  const saved=await s.save('Next Day,7-14 Days',[row('UK 6',0),row('UK 7',2),row('UK 8',0)]);
  assert.equal(saved.status,200,saved.error);
  assert.deepEqual(s.stock('esntls-fast-37'),{'UK 6':0,'UK 7':2,'UK 8':0});
  const f=s.find('esntls-fast-37'),b=s.find('blank-item-037');
  assert.ok(f.publishedAt&&f.variants.every(v=>v.tracked&&v.policy==='DENY'&&v.profile===PROFILES.next));
  assert.equal(b.status,'ACTIVE');assert.ok(b.publishedAt);
  assert.ok(b.variants.every(v=>!v.tracked&&v.policy==='CONTINUE'&&v.profile===PROFILES.standard));
  assert.equal(s.item().shopifyPlaceholder.nextDayVariants['UK 7'],f.variants[1].id.split('/').pop());
});
test('7-14 days alone reopens a closed checkout item without creating next-day stock',async()=>{
  const s=shop([blank({variants:UK.map(size=>variant(size,{tracked:true,policy:'DENY'}))})]);
  {const r=await s.save('7-14 Days');assert.equal(r.status,200,r.error)}
  assert.equal(s.products.length,1);assert.equal(s.products[0].status,'ACTIVE');
  assert.ok(s.products[0].variants.every(v=>!v.tracked&&v.policy==='CONTINUE'));
});
test('existing quantities change, new sizes are added, and a repeat save changes nothing',async()=>{
  const s=shop([blank(),fast({'UK 6':1,'UK 7':0})]);
  assert.deepEqual((await s.call('product-stock/37')).rows.map(r=>r.quantity),[1,0,0]);
  const rows=[row('UK 6',0,1),row('UK 7',3),row('UK 8',4)];
  {const r=await s.save('Next Day,7-14 Days',rows);assert.equal(r.status,200,r.error)}
  assert.deepEqual(s.stock('esntls-fast-37'),{'UK 6':0,'UK 7':3,'UK 8':4});
  assert.equal(s.find('esntls-fast-37').variants[2].sku,'ESNTLS-037-FAST-UK-8');
  const before=s.calls.length;
  await s.save('Next Day,7-14 Days',[row('UK 6',0),row('UK 7',3,3),row('UK 8',4,4)]);
  assert.equal(s.calls.length,before);
});
test('a sale made while the editor is open is not overwritten',async()=>{
  const s=shop([blank(),fast({'UK 6':1,'UK 7':0,'UK 8':0})]);
  const result=await s.save('Next Day',[row('UK 6',5,2)]);
  assert.equal(result.status,400);assert.match(result.error,/changed to 1/);
  assert.equal(s.stock('esntls-fast-37')['UK 6'],1);
});
test('next-day-only stock moves to its own item when 7-14 days is switched on',async()=>{
  const s=shop([blank({status:'ACTIVE',publishedAt:'x',variants:UK.map(size=>variant(size,{tracked:true,policy:'DENY',quantity:size==='UK 7'?2:0}))})],{id:137});
  assert.equal((await s.call('product-stock/137')).hasNextDay,true);
  {const r=await s.save('Next Day',[row('UK 6',1)]);assert.equal(r.status,200,r.error)}
  assert.equal(s.products.length,1);assert.equal(s.stock('blank-item-037')['UK 6'],1);
  {const r=await s.save('Next Day,7-14 Days',[row('UK 6',1,1),row('UK 7',2,2),row('UK 8',0)]);assert.equal(r.status,200,r.error)}
  assert.deepEqual(s.stock('esntls-fast-137'),{'UK 6':1,'UK 7':2,'UK 8':0});
  assert.ok(s.find('blank-item-037').variants.every(v=>!v.tracked));
});
test('colours keep their own quantities',async()=>{
  const s=shop([blank({variants:[variant('S')]})],{name:'Tech Set',category:'Hoodies',sizes:['S','M'],variationName:'Colour',variationValues:['Black','Grey']});
  assert.deepEqual((await s.call('product-stock/37')).rows.map(r=>r.label),['S / Black','S / Grey','M / Black','M / Grey']);
  {const r=await s.save('Next Day,7-14 Days',[row('S / Grey',2),row('M / Black',1)]);assert.equal(r.status,200,r.error)}
  assert.deepEqual(s.stock('esntls-fast-37'),{'S / Black':0,'S / Grey':2,'M / Black':1,'M / Grey':0});
});
test('unsafe or empty requests change nothing',async()=>{
  for(const [delivery,rows,more,expected] of [
    ['Next Day',[row('UK 6',0)],{},/at least one size/],
    ['Next Day',[row('UK 6',-1)],{},/whole quantity/],
    ['Next Day',[row('UK 6',1.5)],{},/whole quantity/],
    ['Next Day',[row('UK 13',1)],{},/not on this product/],
    ['7-14 Days',[],{price:'Out of stock'},/selling price/],
    ['',[],{},/delivery option/]]){
    const s=shop([blank()]);const result=await s.save(delivery,rows,more);
    assert.equal(result.status,400);assert.match(result.error,expected);
    assert.equal(s.products.length,1);assert.equal(s.products[0].status,'DRAFT');
  }
  const running=shop([blank()],{publishJob:{status:'running'}});
  assert.match((await running.save('7-14 Days')).error,/still setting/);
});
