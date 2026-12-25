import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const source=readFileSync(new URL('../cart.js',import.meta.url),'utf8');
const SALE=Date.UTC(2026,11,26,12);
function cart(now=SALE){
  class FakeDate extends Date{constructor(...a){super(...(a.length?a:[now]))}static now(){return now}}
  const ctx=vm.createContext({window:{},Date:FakeDate,URL,Intl,console,localStorage:{getItem:()=>null,setItem(){}},
    document:{readyState:'loading',addEventListener(){},getElementById:()=>null,querySelector:()=>null}});
  // Expose the pricing helpers next to the public cart API.
  const at=source.lastIndexOf('window.EsntlsCart = {');
  vm.runInContext(source.slice(0,at)+'window.internals={cartPricing,activeDiscountCodes,boxingDayNudgeHTML,checkoutUrlForItems};'+source.slice(at),ctx);
  return ctx.window.internals;
}
const item=(price,qty=1,productId='fast-148')=>({productId,name:'Test '+productId,price:'£'+price,qty,variantId:'123',options:{}});

test('£99 and over gets £15 off and the code goes to checkout',()=>{
  const c=cart(),items=[item('99.00')];
  assert.equal(c.cartPricing(items).total,84);
  assert.match(c.checkoutUrlForItems(items),/\?discount=BOXINGDAY15$/);
  assert.equal(c.boxingDayNudgeHTML(items),'');
});
test('under £99 gets no discount and is told what is missing',()=>{
  const c=cart(),items=[item('69.99')];
  assert.equal(c.cartPricing(items).total,69.99);
  assert.equal(c.activeDiscountCodes(items).length,0);
  assert.match(c.boxingDayNudgeHTML(items),/Add £29\.01 more to get £15 off/);
});
test('codes never stack: the bigger saving wins',()=>{
  const c=cart();
  assert.deepEqual([...c.activeDiscountCodes([item('99.99',2,'9')])],['B30PAIR']);
  assert.deepEqual([...c.activeDiscountCodes([item('34.99',1,'54'),item('74.99')])],['BOXINGDAY15']);
  assert.deepEqual([...c.activeDiscountCodes([item('34.99',1,'54'),item('54.99')])],['AIRPROADDON']);
});
test('nothing shows or applies outside the sale dates',()=>{
  for(const now of [Date.UTC(2026,11,23,23,59),Date.UTC(2026,11,29)]){
    const c=cart(now);
    assert.equal(c.activeDiscountCodes([item('120.00')]).length,0);
    assert.equal(c.boxingDayNudgeHTML([item('50.00')]),'');
  }
});
