import { formatCents } from './offerComparison.mjs';

export const MAX_SALE_CENTS = 99_999_999_999_999n;
const RATE_SCALE = 10_000n; // 100.00%

export function settleSale(price,rate,fixed) {
  const proportional = (price * rate + RATE_SCALE / 2n) / RATE_SCALE;
  const totalFees = proportional + fixed;
  return {price,proportional,fixed,totalFees,net:price-totalFees};
}

export function minimumSale(target,rate,fixed) {
  if(rate===RATE_SCALE && settleSale(0n,rate,fixed).net<target) return {reason:'rate'};
  if(settleSale(MAX_SALE_CENTS,rate,fixed).net<target) return {reason:'limit'};
  // Each cent added to sale price adds at most one cent of rate fee, so net is monotone.
  let low=0n,high=MAX_SALE_CENTS;
  while(low<high){
    const mid=(low+high)/2n;
    if(settleSale(mid,rate,fixed).net<target) low=mid+1n;
    else high=mid;
  }
  return settleSale(low,rate,fixed);
}

export function displayNetAmount(cents) {
  return cents<0n?'−'+formatCents(-cents):formatCents(cents);
}
