import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const admin=readFileSync(new URL('../admin.html',import.meta.url),'utf8');
const store=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const between=(text,from,to)=>text.slice(text.indexOf(from),text.indexOf(to,text.indexOf(from)));

function setup(category,fails=false){
  const pill={on:false,classList:{toggle:(_,on)=>{pill.on=on}}};
  const ctx=vm.createContext({products:[{id:1,category}],document:{querySelector:()=>pill},toast(){},
    saveProducts:async()=>{if(fails)throw new Error('offline')}});
  vm.runInContext(between(admin,'async function saveBoxingDay','async function saveEdit('),ctx);
  return {ctx,pill,category:()=>ctx.products[0].category};
}

test('ticking and unticking changes only the Boxing Day category',async()=>{
  const s=setup('Footwear,Summer,B30');
  await s.ctx.saveBoxingDay(1,{checked:true});
  assert.equal(s.category(),'Footwear,Summer,B30,Boxing Day');assert.equal(s.pill.on,true);
  await s.ctx.saveBoxingDay(1,{checked:false});
  assert.equal(s.category(),'Footwear,Summer,B30');assert.equal(s.pill.on,false);
});
test('a failed save puts the product and tick back',async()=>{
  const s=setup('Footwear',true),input={checked:true};
  await s.ctx.saveBoxingDay(1,input);
  assert.equal(s.category(),'Footwear');assert.equal(input.checked,false);assert.equal(input.disabled,false);
});
test('the storefront tab follows the category alone',()=>{
  const line=store.split('\n').find(l=>l.includes("{key:'Boxing Day'"));
  const ctx=vm.createContext({catMatch:(p,c)=>p.cat.split(',').includes(c)});
  const tab=vm.runInContext('('+line.trim().replace(/,$/,'')+')',ctx);
  assert.equal(tab.test({n:'Any product',cat:'Footwear,Boxing Day'}),true);
  assert.equal(tab.test({n:'B30 - Green',name:'B30 - Green',cat:'Footwear'}),false);
});
