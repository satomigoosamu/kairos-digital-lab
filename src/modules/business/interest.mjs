export const FREQUENCIES=Object.freeze([1,2,4,12,365]);
const within=(v,n)=>Number.isFinite(v)&&v>=0&&v<=n;
export function calculateInterest({principal,annualRate,years,mode,compoundsPerYear=1}){
 if(!['simple','compound'].includes(mode))throw new RangeError('mode');
 if(!within(principal,1e12))throw new RangeError('principal');
 if(!within(annualRate,100))throw new RangeError('annualRate');
 if(!within(years,100))throw new RangeError('years');
 if(mode==='compound'&&!FREQUENCIES.includes(compoundsPerYear))throw new RangeError('frequency');
 const r=annualRate/100;
 const growth=mode==='simple'?r*years:Math.expm1(compoundsPerYear*years*Math.log1p(r/compoundsPerYear));
 const interest=principal*growth,final=principal+interest;
 if(!within(final,1e12))throw new RangeError('final');
 return {principal,interest,final};
}
