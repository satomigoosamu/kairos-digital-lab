import test from 'node:test';
import assert from 'node:assert/strict';
import { settleSale, minimumSale, displayNetAmount, MAX_SALE_CENTS } from '../src/modules/business/feeNet.mjs';

test('proportional charge rounds once, adds fixed charge, and can result in negative net',()=>{
 assert.deepEqual(settleSale(100000n,350n,1000n),{price:100000n,proportional:3500n,fixed:1000n,totalFees:4500n,net:95500n});
 assert.equal(settleSale(1n,5000n,0n).net,0n);
 assert.equal(settleSale(3n,5000n,9n).net,-8n);
 assert.equal(displayNetAmount(-8n),'−0.08');
});
test('reverse quote is the minimal cent that yields the target under actual rounding',()=>{
 const ex=minimumSale(100000n,350n,1000n);
 assert.equal(ex.price,104663n);
 assert.equal(ex.net,100000n);
 for(const rate of [0n,1n,299n,350n,5000n,9999n]){
  for(const fixed of [0n,1n,20n,150n]){
   for(const target of [0n,1n,2n,99n,104n,5000n]){
    const result=minimumSale(target,rate,fixed);
    assert.ok(result.net>=target,JSON.stringify({rate:Number(rate),fixed:Number(fixed),target:Number(target)}));
    if(result.price>0n) assert.ok(settleSale(result.price-1n,rate,fixed).net<target);
   }
  }
 }
});
test('distinguishes exhausted percentage, input price cap, and attainable zero',()=>{
 assert.deepEqual(minimumSale(1n,10000n,0n),{reason:'rate'});
 assert.deepEqual(minimumSale(0n,10000n,1n),{reason:'rate'});
 assert.deepEqual(minimumSale(MAX_SALE_CENTS,0n,1n),{reason:'limit'});
 assert.equal(minimumSale(0n,10000n,0n).price,0n);
 assert.equal(minimumSale(MAX_SALE_CENTS,0n,0n).price,MAX_SALE_CENTS);
});
