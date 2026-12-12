import {signs,topics,readingFor} from './readings.mjs';

const byId=id=>document.getElementById(id);
const signGroup=byId('signs');
let signId=null,topic='general',period='today';
const periodLabel={today:'今日',week:'本週'};
const signButtons=new Map();
const glyphs=Object.freeze({
 aries:'M12 20c-1-5-2-12-6-12-2 0-3 2-2 4m8 8c1-5 2-12 6-12 2 0 3 2 2 4',
 taurus:'M6 4c3 0 3 5 6 5s3-5 6-5M12 9a5.5 5.5 0 1 0 .01 0Z',
 gemini:'M6 4q6 3 12 0M6 20q6-3 12 0M9 5v14m6-14v14',
 cancer:'M4 10c2-5 8-6 13-4m3 8c-2 5-8 6-13 4M7 9a2.8 2.8 0 1 0 .01 0ZM17 9.4a2.8 2.8 0 1 0 .01 0Z',
 leo:'M8 16c4-1 3-5 3-8 0-5 7-5 7 0 0 4-5 6-5 10 0 2 3 3 5 1M8 10a3 3 0 1 0 .01 0Z',
 virgo:'M4 7c4-2 4 1 4 3v8m0-8c0-5 5-5 5 0v8m0-8c0-5 5-5 5 0s-3 4-3 6 3 4 5 3',
 libra:'M4 18h16M4 14h5a4 4 0 1 1 6 0h5',
 scorpio:'M3 7c4-2 4 1 4 3v8m0-8c0-5 5-5 5 0v8m0-8c0-5 5-5 5 0v6c0 2 1 2 3 2h1m-2-2 2 2-2 2',
 sagittarius:'M5 19 19 5m-7 0h7v7M7 9l8 8',
 capricorn:'M3 8c4 0 5 5 6 10 2-3 2-10 5-10 4 0-1 11 3 12 3 1 5-5 2-6-3-1-3 5-7 6',
 aquarius:'m3 10 3-3 3 3 3-3 3 3 3-3 3 3M3 17l3-3 3 3 3-3 3 3 3-3 3 3',
 pisces:'M6 4c6 3 6 13 0 16M18 4c-6 3-6 13 0 16M5 12h14',
});
function drawSign(container,sign){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('focusable','false');
 path.setAttribute('d',glyphs[sign.id]);
 svg.append(path);
 container.replaceChildren(svg);
}

const topicButtons=[...document.querySelectorAll('button[data-topic]')];
const periodButtons=[...document.querySelectorAll('button[data-period]')];
function update(){
 const result=readingFor(signId,topic,period);
 if(!result)return;
 byId('controls').hidden=false;
 byId('mode').hidden=false;
 drawSign(byId('sigil'),result.sign);
 byId('reading-title').textContent=result.sign.name;
 byId('reading').dataset.element=result.sign.element;
 byId('mode').textContent=periodLabel[period]+'｜'+topics[topic];
 byId('reading-text').textContent=result.text;
 for(const [id,btn] of signButtons)btn.setAttribute('aria-pressed',String(id===signId));
 for(const btn of topicButtons)btn.setAttribute('aria-pressed',String(btn.dataset.topic===topic));
 for(const btn of periodButtons)btn.setAttribute('aria-pressed',String(btn.dataset.period===period));
}
for(const s of signs){
 const btn=document.createElement('button'),glyph=document.createElement('span'),name=document.createElement('span');
 btn.type='button';
 btn.dataset.element=s.element;
 btn.setAttribute('aria-pressed','false');
 glyph.className='glyph';
 glyph.setAttribute('aria-hidden','true');
 drawSign(glyph,s);
 name.textContent=s.name;
 btn.append(glyph,name);
 btn.addEventListener('click',()=>{if(signId!==s.id){signId=s.id;update();}});
 signButtons.set(s.id,btn);
 signGroup.append(btn);
}
for(const btn of topicButtons)btn.addEventListener('click',()=>{if(signId&&topic!==btn.dataset.topic){topic=btn.dataset.topic;update();}});
for(const btn of periodButtons)btn.addEventListener('click',()=>{if(signId&&period!==btn.dataset.period){period=btn.dataset.period;update();}});
