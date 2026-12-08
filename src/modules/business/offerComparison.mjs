import { parseAmount } from './margin.mjs';

export const OFFER_MODES = Object.freeze({
  percent: '整組打折',
  off: '整組現折',
  second: '第二件打折',
  bundle: '多件組合價',
});

export class OfferError extends Error {
  constructor(field,message) { super(message);this.field=field; }
}

const localized = new Intl.NumberFormat('zh-TW');
const divide = (n,d) => (n + d / 2n) / d;

export function formatCents(cents) {
  return `${localized.format(cents / 100n)}.${String(cents % 100n).padStart(2,'0')}`;
}

function money(input,field) {
  const n = parseAmount(input);
  if(n===null) throw new OfferError(field,'請輸入非負金額，最多兩位小數，不加千分位。');
  return n;
}

function quantity(input) {
  if(typeof input!=='string' || input.length>16 || !/^[1-9]\d{0,3}$/u.test(input.normalize('NFKC').trim())) {
    throw new OfferError('count','請輸入 1–9,999 件。');
  }
  return BigInt(input.normalize('NFKC').trim());
}

function fold(input) {
  const n = parseAmount(input);
  if(n===null || n>1000n) throw new OfferError('fold','請輸入 0–10 折，最多兩位小數。');
  return n;
}

export function totalOffer(offer) {
  if(!offer || !Object.hasOwn(OFFER_MODES,offer.mode)) throw new OfferError('mode','請選擇優惠類型。');
  let count,total;
  if(offer.mode==='bundle'){
    count=quantity(offer.count);
    total=money(offer.bundle,'bundle');
  } else {
    const unit=money(offer.price,'price');
    if(offer.mode==='second'){
      count=2n;
      total=unit+divide(unit*fold(offer.fold),1000n);
    }else{
      count=quantity(offer.count);
      const original=unit*count;
      if(offer.mode==='percent') total=divide(original*fold(offer.fold),1000n);
      else{
        const discount=money(offer.off,'off');
        if(discount>original) throw new OfferError('off','現折金額不能超過原價合計。');
        total=original-discount;
      }
    }
  }
  return {count,total,average:divide(total,count)};
}

export function compareUnitPrices(a,b) {
  const left=a.total*b.count,right=b.total*a.count;
  return left<right?'a':left>right?'b':'tie';
}
