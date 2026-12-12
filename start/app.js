import { CATALOG_MODULES, MODULE_DETAILS, searchModules } from '../src/registry/moduleCatalog.js';
import { CATALOG_SECTIONS as groups, catalogSectionFor } from '../src/registry/catalogSections.mjs';
import { pdfModeForSearch } from '../src/modules/pdfPages/pdfPageModes.mjs';
const tools = CATALOG_MODULES.map(tool => ({
 ...tool, section:catalogSectionFor(tool.categoryId).id, description:MODULE_DETAILS[tool.id].description,
}));
const byTool = new Map(tools.map(tool=>[tool.id,tool]));
const entryLink = (id,mode) => id==='tarot'?'/tarot-ink/':(byTool.get(id)?.staticPage??('/#tool/'+id+(mode ? '/'+mode.id : '')));
const icons={
 office:'<path d="M3 6h6l2 3h10v10H3z"/><path d="M7 12h10M7 15h7"/>',
 learning:'<path d="m2 9 10-5 10 5-10 5-10-5zM6 12v5c4 3 8 3 12 0v-5"/>',
 business:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18M10 13v2h4v-2"/>',
 engineering:'<path d="m3 15 12-12 6 6L9 21zM13 5l3 3M9 9l3 3m-7 1 3 3"/>',
 ai:'<path d="m12 2 1.4 5.6L19 9l-5.6 1.4L12 16l-1.4-5.6L5 9l5.6-1.4L12 2zM20 14v6m-3-3h6M5 15v6m-3-3h6"/>',
 fortune:'<path d="m12 2 2.2 6.8L21 11l-6.8 2.2L12 20l-2.2-6.8L3 11l6.8-2.2L12 2zM20 16v6m-3-3h6"/>',
 productivity:'<circle cx="12" cy="13" r="8"/><path d="M10 2h4M12 9v5l3 2"/>',
};
const byId=id=>document.getElementById(id);
const groupOf=id=>groups.find(item=>item.id===id);
const normalize=s=>s.normalize('NFKC').toLowerCase().trim();
const make=(tag,className,text)=>{const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;};
const search=byId('search'), browse=byId('browse'), results=byId('search-results');
let previousHomeFocus=null;
function toolRow(item,showCategory=false){
 const li=make('li'), a=make('a','result-row'), copy=make('span');
 const mode=showCategory&&item.id==='pdf-pages'?pdfModeForSearch(search.value):null;
 a.href=entryLink(item.id,mode);
 copy.append(make('strong','',mode?.label??item.label),make('small','',item.description));
 if(showCategory)copy.append(make('small','',groupOf(item.section).label));
 a.append(copy);li.append(a);return li;
}
const links=new Map();
for(const group of groups){
 const li=make('li'), a=make('a','cat'), icon=make('span','cat-icon'), info=make('span','cat-info');
 a.href='#category/'+group.id;
 icon.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" aria-hidden="true">'+icons[group.id]+'</svg>';
 info.append(make('strong','',group.label),make('small','',group.description));
 a.append(icon,info,make('span','cat-count',String(tools.filter(tool=>tool.section===group.id).length)+' 項'));
 li.append(a);byId('categories').append(li);links.set(group.id,a);
}
function matched(){
 return searchModules(search.value).map(tool=>byTool.get(tool.id));
}
function showSearch(){
 const q=normalize(search.value), matches=matched();
 browse.hidden=!!q;results.hidden=!q;byId('clear').hidden=!search.value;
 byId('matches').textContent=matches.length ? matches.length+' 個工具' : '找不到工具，試試別的關鍵字。';
 byId('results').replaceChildren(...matches.map(t=>toolRow(t,true)));
}
search.addEventListener('input',showSearch);
search.addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
 const exactGroup=groups.find(c=>normalize(c.label)===normalize(search.value));
 const list=matched();
 if(exactGroup){e.preventDefault();previousHomeFocus=search;location.hash='category/'+exactGroup.id;}
 else if(list.length===1){e.preventDefault();location.assign(entryLink(list[0].id,list[0].id==='pdf-pages'?pdfModeForSearch(search.value):null));}
});
byId('clear').addEventListener('click',()=>{search.value='';showSearch();search.focus();});
for(const button of document.querySelectorAll('[data-example]')){
 button.addEventListener('click',()=>{search.value=button.dataset.example;showSearch();search.focus();});
}
byId('home').addEventListener('click',e=>{
 const anchor=e.target instanceof Element?e.target.closest('a[href^="#category/"],a[href^="#tool/"]'):null;
 if(anchor)previousHomeFocus=anchor;
});
let lastView='home';
function render(initial=false){
 const [kind,id]=location.hash.slice(1).split('/');
 const group=kind==='category'?groupOf(id):null, tool=kind==='tool'?tools.find(t=>t.id===id):null;
 const view=group?'category':tool?'tool':'home';
 byId('home').hidden=view!=='home';byId('category').hidden=view!=='category';byId('tool').hidden=view!=='tool';
 if(group){
  byId('category-title').textContent=group.label;byId('category-description').textContent=group.description;
  byId('category-tools').replaceChildren(...tools.filter(t=>t.section===group.id).map(t=>toolRow(t)));
  if(!initial)byId('category-title').focus();
 }else if(tool){
  const parent=groupOf(tool.section);
  byId('open-tool').href=entryLink(tool.id);
  byId('tool-title').textContent=tool.label;byId('tool-description').textContent=tool.description;
  byId('tool-back').href='#category/'+parent.id;byId('tool-back').textContent='回'+parent.label;
  if(!initial)byId('tool-title').focus();
 }else if(!initial&&lastView!=='home'){
  (previousHomeFocus?.isConnected?previousHomeFocus:search).focus();
 }
 if(!initial&&view!=='home')window.scrollTo(0,0);
 lastView=view;
}
window.addEventListener('hashchange',()=>render());
const stack=byId('paper-stack'), initialPages=Array.from(stack.children), reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
function place(pages){
 const rects=new Map(Array.from(stack.children,x=>[x,x.getBoundingClientRect()]));
 stack.replaceChildren(...pages);
 if(!reduce.matches)for(const node of pages){
  const before=rects.get(node), after=node.getBoundingClientRect(), dx=before.left-after.left;
  if(dx)node.animate([{transform:'translateX('+dx+'px)'},{transform:'translateX(0)'}],{duration:220,easing:'ease-out'});
 }
 byId('demo-order').textContent='目前順序：'+pages.map(x=>x.dataset.page).join('、');
}
byId('reorder').addEventListener('click',()=>{
 place([initialPages[2],initialPages[0],initialPages[1]]);byId('reset').hidden=false;byId('reorder').hidden=true;byId('reset').focus();
});
byId('reset').addEventListener('click',()=>{
 place(initialPages);byId('reorder').hidden=false;byId('reset').hidden=true;byId('reorder').focus();
});
showSearch();render(true);
