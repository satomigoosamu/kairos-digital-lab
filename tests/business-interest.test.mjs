import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateInterest as calc} from '../src/modules/business/interest.mjs';
const base={principal:10000,annualRate:5,years:2,mode:'compound'};
test('independent fixed values for simple, annual and monthly terms',()=>{
 assert.equal(calc({...base,mode:'simple'}).final,11000);
 assert.ok(Math.abs(calc(base).final-11025)<1e-9);
 assert.ok(Math.abs(calc({...base,compoundsPerYear:12}).final-11049.413355583242)<1e-8);
});
test('invalid input or unbounded results are blocked',()=>{
 for(const patch of [{principal:-1},{annualRate:101},{years:Infinity},{compoundsPerYear:3},{mode:'x'},{principal:1e12,annualRate:100,years:100}])assert.throws(()=>calc({...base,...patch}),RangeError);
});
