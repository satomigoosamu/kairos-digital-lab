import {mountWheel} from './wheel.mjs';
import {signs,readingFor,signOpening} from './readings.mjs';
import {overviewFor,editionFor,taipeiDate} from './editions.mjs';

const byId=id=>document.getElementById(id);
const signGroup=byId('signs');
let signId=null,period='today';
let lastSign=null,lastDate=null;
const shortDate=key=>key.slice(5).replace('-', '/');
const weekLabel=({monday,sunday})=>monday.replaceAll('-', '/')+'－'+(monday.slice(0,4)===sunday.slice(0,4)?shortDate(sunday):sunday.replaceAll('-', '/'));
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
// Decorative silhouettes, not observational star maps.
const starLines={
 aries:[[3,15],[9,8],[15,10],[21,13]],
 taurus:[[3,6],[10,14],[21,17],[10,14],[14,10],[21,5]],
 gemini:[[5,20],[6,13],[7,5],[16,4],[17,12],[19,20]],
 cancer:[[5,19],[12,12],[12,4],[12,12],[19,18]],
 leo:[[3,16],[10,13],[16,17],[21,9],[17,4],[11,6],[10,13]],
 virgo:[[3,17],[8,13],[10,5],[13,11],[19,8],[21,15],[13,11],[8,13],[13,20]],
 libra:[[4,17],[9,7],[17,8],[21,16],[4,17]],
 scorpio:[[4,6],[8,10],[12,13],[14,19],[18,21],[21,18],[19,15]],
 sagittarius:[[3,18],[7,8],[14,9],[19,15],[14,19],[3,18],[14,9],[15,4],[19,15]],
 capricorn:[[3,6],[8,8],[16,8],[21,5],[19,13],[12,19],[7,15],[3,6]],
 aquarius:[[3,15],[8,11],[13,14],[15,7],[20,5],[15,7],[21,13]],
 pisces:[[3,9],[5,5],[8,9],[5,12],[3,9],[10,15],[16,20],[18,12],[21,7],[18,4],[16,8],[18,12]],
};
function drawConstellation(container,sign){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 const points=starLines[sign.id];
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('focusable','false');
 path.setAttribute('d','M'+points.map(p=>p.join(',')).join(' L'));
 path.setAttribute('pathLength','100');
 svg.append(path);
 for(const point of new Set(points.map(p=>p.join(',')))){
  const [x,y]=point.split(',');
  const star=document.createElementNS(ns,'circle');
  star.setAttribute('cx',x);star.setAttribute('cy',y);star.setAttribute('r','.85');
  svg.append(star);
 }
 container.replaceChildren(svg);
}
function drawSign(container,sign){
 const ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');
 svg.setAttribute('focusable','false');
 path.setAttribute('d',glyphs[sign.id]);
 svg.append(path);
 container.replaceChildren(svg);
}

const themes=[...document.querySelectorAll('.theme-list details')];
const periodButtons=[...document.querySelectorAll('button[data-period]')];
function update(){
 const result=readingFor(signId,'general',period);
 if(!result)return;
 byId('controls').hidden=false;
 if(lastSign!==signId){
  drawConstellation(byId('sigil'),result.sign);
  lastSign=signId;
 }
 byId('reading-title').textContent=result.sign.name;
 byId('wheel-selection').textContent=result.sign.name;
 byId('reading').dataset.element=result.sign.element;
 const instant=new Date();
 const edition=overviewFor(instant);
 lastDate=edition.date;
 const letter=period==='today'?edition.day:null;
 const scenes=period==='week'?edition.week:null;
 byId('edition-label').textContent=period==='today'?'今日星象信':'一週三幕';
 byId('issue-date').hidden=false;
 byId('issue-date').textContent=letter?edition.date.replaceAll('-', '/'):scenes?weekLabel(edition):'常備星座手記';
 byId('daily-letter').hidden=!letter;
 byId('week-scenes').hidden=!scenes;
 if(letter){
  byId('letter-headline').textContent=letter.headline;
  byId('letter-action').textContent=signOpening(signId,period)+letter.action;
 }
 if(scenes)for(const [i,id] of ['scene-start','scene-middle','scene-end'].entries())byId(id).textContent=(i===0?signOpening(signId,period):'')+scenes[i];
 const overview=byId('reading-text');
 overview.hidden=Boolean(letter||scenes);
 overview.textContent='這期未刊，可以展開下方主題。';
 byId('theme-list').hidden=false;
 for(const group of themes){
  const topic=group.dataset.topic;
  group.querySelector('[data-sign-note]').textContent=readingFor(signId,topic,period).text;
  const tip=group.querySelector('[data-edition-tip]');
  const issue=editionFor(topic,instant);
  const dated=period==='today'?issue.day?.action:issue.week&&issue.week.join('；')+'。';
  tip.hidden=!dated;
  tip.textContent=dated?dated:'';
 }
 for(const [id,buttons] of signButtons)for(const btn of buttons)btn.setAttribute('aria-pressed',String(id===signId));
 for(const btn of periodButtons)btn.setAttribute('aria-pressed',String(btn.dataset.period===period));
}
function makeSignButton(s,compact){
 const btn=document.createElement('button'),glyph=document.createElement('span'),name=document.createElement('span');
 btn.type='button';
 btn.dataset.element=s.element;
 btn.setAttribute('aria-pressed','false');
 btn.setAttribute('aria-label',s.name);
 glyph.className='glyph';
 glyph.setAttribute('aria-hidden','true');
 drawSign(glyph,s);
 name.setAttribute('aria-hidden','true');
 name.textContent=compact?s.name.slice(0,-1):s.name;
 btn.append(glyph,name);
 btn.addEventListener('click',()=>{if(signId!==s.id){signId=s.id;update();}});
 return btn;
}
for(const [i,s] of signs.entries()){
 const wheelButton=makeSignButton(s,true),listButton=makeSignButton(s,false);
 const pos=i*Math.PI/6-Math.PI/2;
 wheelButton.style.setProperty('--x',(50+41*Math.cos(pos))+'%');
 wheelButton.style.setProperty('--y',(50+41*Math.sin(pos))+'%');
 signButtons.set(s.id,[wheelButton,listButton]);
 signGroup.append(wheelButton);
 byId('sign-list').append(listButton);
}
mountWheel(byId('star-wheel'),byId('rotate-left'),byId('rotate-right'),byId('sparkle-toggle'));
byId('star-picker').hidden=false;
for(const btn of periodButtons)btn.addEventListener('click',()=>{if(signId&&period!==btn.dataset.period){period=btn.dataset.period;update();}});

// Recheck the issue when a long-lived tab crosses midnight or returns to the foreground.
function refreshIssue(){if(signId&&lastDate!==taipeiDate())update();}
setInterval(refreshIssue,30000);
window.addEventListener('pageshow',refreshIssue);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshIssue();});
