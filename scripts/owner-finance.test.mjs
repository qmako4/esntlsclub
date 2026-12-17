import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createRequire } from 'node:module';

const source = readFileSync(new URL('../worker/r2-worker.js', import.meta.url), 'utf8');
const code = source.slice(source.indexOf('function supplierFinanceMoney('), source.indexOf('async function handleSupplierPortalApi('));
const pageCode = source.slice(source.indexOf('function ownerFinanceHtmlResponse('), source.indexOf('__name(ownerFinanceHtmlResponse'));
const orders = [
  {key:'before',orderName:'#1233',orderDate:'2026-09-22T19:05:17Z',salesTotal:1000,items:[{itemKey:'1',sourceProductId:'1',productName:'B30',quantity:1}]},
  {key:'after',orderName:'#1234',orderDate:'2026-09-23T19:05:17Z',salesTotal:2644.68,items:[{itemKey:'2',sourceProductId:'2',productName:'Known item',quantity:1}]}
];
function harness(initial = {}) {
  let state = structuredClone(initial), writes = 0;
  const env = {BUCKET:{
    async get(){return {text:async()=>JSON.stringify(state)}},
    async put(key,value){state=JSON.parse(value);writes++}
  }};
  const ctx=vm.createContext({
    Response,Request,crypto:webcrypto,JSON,Date,Set,Map,Number,Math,Object,
    __name:f=>f,__name2:f=>f,_b:undefined,__template:(cooked,raw=cooked.slice())=>Object.freeze(Object.defineProperty(cooked,"raw",{value:Object.freeze(raw)})),SUPPLIER_FINANCE_STATE_KEY:'finance.json',JSON_CONTENT_TYPE:'application/json',cors:{},
    safeMessageLine:v=>String(v??'').trim(),
    slugify:v=>String(v).toLowerCase().replace(/[^a-z0-9]+/g,'-'),
    uniqueList:v=>[...new Set(v)],
    listSupplierPortalOrders:async()=>orders,
    json:(data,status=200)=>new Response(JSON.stringify(data),{status}),
  });
  vm.runInContext(code+'\n'+pageCode,ctx);
  return {ctx,env,state:()=>state,writes:()=>writes,
    snapshot:s=>ctx.supplierFinanceSnapshot(orders,s),
    async update(body){
      const response=await ctx.handleSupplierFinanceApi(new Request('https://test/supplier-finance-api/update',{method:'POST',body:JSON.stringify(body)}),env,['supplier-finance-api','update']);
      return {status:response.status,...await response.json()};
    }};
}
const existing={costs:{'2':1331},supplierPaid:1000,ownerPaid:500};

test('existing payments reduce balances, not profit; cutoff is unchanged',()=>{
  const f=harness().snapshot(existing);
  assert.equal(f.supplierRemaining,331);
  assert.equal(f.yourShareRemaining,156.84);
  assert.equal(f.brotherShareRemaining,656.84);
  assert.equal(f.estimatedProfit,1313.68);
  assert.equal(f.outstandingOrderCount,1);
  assert.equal(f.salesTotal,2644.68);
});
test('all paid totals persist, repeated saves do not double-count',async()=>{
  const h=harness(existing);
  const body={action:'set-payments',supplierPaid:'1100.00',ownerPaid:'600',brotherPaid:'100'};
  const result=await h.update(body);
  assert.equal(result.status,200);
  assert.equal(result.finance.supplierRemaining,231);
  assert.equal(result.finance.yourShareRemaining,56.84);
  assert.equal(result.finance.brotherShareRemaining,556.84);
  await h.update(body);
  assert.equal(h.state().paymentHistory.length,1);
  assert.equal(h.state().paymentHistory[0].previous.supplierPaid,1000);
  assert.equal(h.state().costs['2'],1331);
});
test('correcting or omitting a payment total preserves the other recipients',async()=>{
  const h=harness({...existing,brotherPaid:50});
  const result=await h.update({action:'set-payments',ownerPaid:450});
  assert.equal(result.finance.yourShareRemaining,206.84);
  assert.equal(h.state().supplierPaid,1000);
  assert.equal(h.state().brotherPaid,50);
});
test('invalid payment values never write saved data',async()=>{
  for(const value of ['', ' ', null, false, [], {}, -1, 'NaN', 'Infinity', 1.001, 1e12]){
    const h=harness(existing);
    assert.equal((await h.update({action:'set-payments',supplierPaid:value})).status,400,String(value));
    assert.equal(h.writes(),0);
  }
  assert.equal((await harness(existing).update({action:'set-payments'})).status,400);
});
test('overpayment is retained as credit and odd pennies reconcile',()=>{
  const h=harness();
  let f=h.snapshot({...existing,supplierPaid:2000,ownerPaid:900});
  assert.equal(f.supplierRemaining,-669);
  assert.equal(f.yourShareRemaining,-243.16);
  f=h.snapshot({...existing,otherCosts:0.01});
  assert.equal(Math.round((f.yourShare+f.brotherShare)*100),Math.round(f.estimatedProfit*100));
});
test('other costs reduce both shares without losing payments',async()=>{
  const h=harness({...existing,brotherPaid:50});
  const result=await h.update({action:'set-other-costs',otherCosts:100});
  assert.equal(result.finance.yourShareRemaining,106.84);
  assert.equal(result.finance.brotherShareRemaining,556.84);
  assert.equal(result.finance.supplierRemaining,331);
});
test('old saved schema migrates safely and malformed state fails closed',async()=>{
  const h=harness(existing);
  const state=await h.ctx.readSupplierFinanceState(h.env);
  assert.equal(state.brotherPaid,0);
  assert.equal(state.paymentHistory.length,0);
  h.env.BUCKET.get=async()=>({text:async()=>'{broken'});
  await assert.rejects(()=>h.ctx.readSupplierFinanceState(h.env),/No balances have been changed/);
  assert.equal(h.writes(),0);
});
test('legacy close and undo retain payment values',async()=>{
  const h=harness({...existing,brotherPaid:50});
  await h.update({action:'settle'});
  assert.equal(h.state().brotherPaid,0);
  const result=await h.update({action:'undo-last-settlement'});
  assert.equal(result.finance.supplierPaid,1000);
  assert.equal(result.finance.yourSharePaid,500);
  assert.equal(result.finance.brotherSharePaid,50);
});
test('page and inline JavaScript parse, with no legacy reset button',async()=>{
  const html=await harness().ctx.ownerFinanceHtmlResponse().text();
  for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
  assert.match(html,/Add payment/);
  assert.doesNotMatch(html,/Save paid totals/);
  assert.doesNotMatch(html,/MutationObserver|data-finance-settle/);
});
test('adding a payment adds to the total, once per payment id',async()=>{
  const h=harness(existing);
  const r1=await h.update({action:'add-payments',ownerPaid:'500',paymentId:'p1'});
  assert.equal(r1.status,200);
  assert.equal(r1.finance.yourSharePaid,1000);
  assert.equal(r1.finance.supplierPaid,1000);
  const again=await h.update({action:'add-payments',ownerPaid:'500',paymentId:'p1'});
  assert.equal(again.status,200);
  assert.equal(again.finance.yourSharePaid,1000);
  const r2=await h.update({action:'add-payments',ownerPaid:'500',supplierPaid:'31',paymentId:'p2'});
  assert.equal(r2.finance.yourSharePaid,1500);
  assert.equal(r2.finance.supplierRemaining,300);
  assert.equal(h.state().paymentHistory.length,2);
  assert.deepEqual(h.state().paymentHistory[1].added,{ownerPaid:500,supplierPaid:31});
  assert.equal(h.state().paymentHistory[1].previous.ownerPaid,1000);
});
test('a minus payment corrects a mistake but never below zero; blank, zero and bad amounts are refused',async()=>{
  const h=harness(existing);
  const fixed=await h.update({action:'add-payments',ownerPaid:'-200',paymentId:'m1'});
  assert.equal(fixed.finance.yourSharePaid,300);
  const writes=h.writes();
  for(const body of [{ownerPaid:'-301'},{ownerPaid:''},{ownerPaid:'0'},{},{ownerPaid:'1.234'},{ownerPaid:'abc'},{ownerPaid:'2e9'},{ownerPaid:null}]){
    assert.equal((await h.update({action:'add-payments',paymentId:'x',...body})).status,400,JSON.stringify(body));
  }
  assert.equal((await h.update({action:'add-payments',ownerPaid:'5'})).status,400);
  assert.equal(h.writes(),writes);
  assert.equal(h.state().ownerPaid,300);
});
function pageHarness(h){
  const nodes=new Map(),previews=new Map(),events={};
  let rendered='',fail=false,posts=[];
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{id,value:'',textContent:'',disabled:false,className:'',addEventListener(type,fn){events[id+':'+type]=fn}});
    return nodes.get(id);
  };
  const panel=node('ownerFinancePanel');
  Object.defineProperty(panel,'innerHTML',{get:()=>rendered,set:value=>{
    rendered=value;
    for(const match of value.matchAll(/<input id="([^"]+)"[^>]* value="([^"]*)"/g))node(match[1]).value=match[2];
  }});
  panel.querySelectorAll=()=>[];
  panel.querySelector=selector=>{if(!previews.has(selector))previews.set(selector,{textContent:'',className:''});return previews.get(selector)};
  return {node,events,previews,rendered:()=>rendered,posts,setFail(v){fail=v},ctx:vm.createContext({Intl,Number,Math,Object,Array,String,JSON,console,Date,AbortController,setTimeout,clearTimeout,
    document:{getElementById:node,querySelectorAll:()=>[node('refreshBtn')]},
    window:{addEventListener(){}},confirm:()=>true,
    fetch:async(url,options)=>{
      if(options.method==='POST')posts.push(JSON.parse(options.body));
      if(fail)return {ok:false,json:async()=>({error:'Temporary save failure'})};
      const f=options.method==='POST'?(await h.update(JSON.parse(options.body))).finance:h.snapshot(await h.ctx.readSupplierFinanceState(h.env));
      return {ok:true,json:async()=>({finance:f})};
    }
  })};
}
test('dashboard adds a payment, clears the box, and retries a failed save with the same id',async()=>{
  const h=harness(existing);
  const html=await h.ctx.ownerFinanceHtmlResponse().text();
  const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  const p=pageHarness(h);
  vm.runInContext(script,p.ctx);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  await tick();
  assert.equal(p.node('pageStatus').textContent,'');assert.match(p.rendered(),/£331.00/);
  assert.equal(p.node('supplierPaid').value,'');
  assert.equal(p.node('ownerPaid').value,'');
  assert.match(p.rendered(),/Paid so far<\/span><strong>£500.00/);
  assert.match(p.rendered(),/Add Qasim\u2019s share payment/);
  const button={textContent:'Add payment',disabled:false};
  const submit=()=>p.events['ownerFinancePanel:submit']({preventDefault(){},target:{id:'paymentForm',reportValidity:()=>true,querySelector:()=>button}});
  submit();await tick();
  assert.equal(p.posts.length,0);
  assert.equal(p.node('pageStatus').textContent,'Enter an amount to add, e.g. 500.');
  p.node('ownerPaid').value='100';
  p.events['ownerFinancePanel:input']({target:{id:'ownerPaid'}});
  assert.equal(p.previews.get('[data-preview="ownerPaid"]').textContent,'New total £600.00 \xB7 remaining £56.84');
  p.setFail(true);
  submit();await tick();
  assert.equal(p.node('ownerPaid').value,'100');
  assert.equal(p.node('pageStatus').textContent,'Temporary save failure');
  assert.equal(button.textContent,'Add payment');
  p.setFail(false);
  submit();await tick();
  assert.equal(p.posts[0].paymentId,p.posts[1].paymentId);
  assert.equal(h.state().ownerPaid,600);
  assert.equal(p.node('ownerPaid').value,'');
  assert.match(p.rendered(),/Payment added: Qasim \+£100.00/);
  p.node('ownerPaid').value='100';
  submit();await tick();
  assert.notEqual(p.posts[2].paymentId,p.posts[1].paymentId);
  assert.equal(h.state().ownerPaid,700);
});
test('dashboard shows Nadeem\u2019s 50% card and adds his payment',async()=>{
  const h=harness(existing);
  const html=await h.ctx.ownerFinanceHtmlResponse().text();
  const script=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1];
  const p=pageHarness(h);
  vm.runInContext(script,p.ctx);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  await tick();
  assert.match(p.rendered(),/<h3>Nadeem\u2019s 50%<\/h3>/);
  assert.match(p.rendered(),/Add Nadeem\u2019s share payment/);
  assert.doesNotMatch(p.rendered(),/Brother/);
  const button={textContent:'Add payment',disabled:false};
  p.node('brotherPaid').value='100';
  p.events['ownerFinancePanel:submit']({preventDefault(){},target:{id:'paymentForm',reportValidity:()=>true,querySelector:()=>button}});
  await tick();
  assert.equal(h.state().brotherPaid,100);
  assert.match(p.rendered(),/Payment added: Nadeem \+£100.00/);
});
test('mobile browser integration (opt in with FINANCE_BROWSER_TEST=1)',{skip:process.env.FINANCE_BROWSER_TEST!=='1'},async()=>{
  const require=createRequire(import.meta.url);
  const {chromium}=require('playwright');
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
    const h=harness(existing);
    let fail=false,delay=0;
    await page.route('https://finance.test/**',async route=>{
      const request=route.request();
      if(request.url().includes('/supplier-finance-api/')){
        if(delay)await new Promise(r=>setTimeout(r,delay));
        if(fail){await route.fulfill({status:500,contentType:'application/json',body:JSON.stringify({error:'Temporary save failure'})});return}
        let f;
        if(request.method()==='POST')f=(await h.update(request.postDataJSON())).finance;
        else f=h.snapshot(await h.ctx.readSupplierFinanceState(h.env));
        await route.fulfill({contentType:'application/json',body:JSON.stringify({finance:f})});
      }else await route.fulfill({contentType:'text/html',body:await h.ctx.ownerFinanceHtmlResponse().text()});
    });
        await page.goto('https://finance.test/owner-finance');
    const add=page.getByRole('button',{name:'Add payment'});
    await add.waitFor();
    assert.equal(await page.locator('.card .amount').nth(1).textContent(),'£156.84');
    assert.equal(await page.locator('#ownerPaid').inputValue(),'');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    await page.locator('#ownerPaid').fill('100');
    if(process.env.FINANCE_SCREENSHOT)await page.locator('#paymentForm').evaluate(el=>el.closest('section').scrollIntoView()),await page.screenshot({path:process.env.FINANCE_SCREENSHOT});
    delay=300;
    await Promise.all([add.click(),add.click({force:true,delay:120}).catch(()=>{})]);
        await page.getByText('Payment added. Totals and remaining balances are up to date.').waitFor();
    delay=0;
    assert.equal(h.state().ownerPaid,600);
    assert.equal(h.state().paymentHistory.length,1);
    assert.equal(await page.locator('#ownerPaid').inputValue(),'');
    assert.equal(await page.locator('.card .amount').nth(1).textContent(),'£56.84');
    await page.locator('#paymentTakeOff').check();
    await page.locator('#ownerPaid').fill('40');
    await page.getByText('New total £560.00').waitFor();
    if(process.env.FINANCE_SCREENSHOT)await page.locator('#paymentForm').evaluate(el=>el.closest('section').scrollIntoView()),await page.screenshot({path:process.env.FINANCE_SCREENSHOT.replace('.png','-takeoff.png')});
    await page.getByRole('button',{name:'Take off payment'}).click();
    await page.getByText('Payment taken off. Totals and remaining balances are up to date.').waitFor();
    assert.equal(h.state().ownerPaid,560);
    assert.equal(await page.locator('#paymentTakeOff').isChecked(),false);
    fail=true;
    await page.locator('#supplierPaid').fill('50');
    await add.click();
    await page.getByText('Temporary save failure').waitFor();
    assert.equal(await page.locator('#supplierPaid').inputValue(),'50');
    assert.equal(await add.isEnabled(),true);
  }finally{await browser.close()}
});
