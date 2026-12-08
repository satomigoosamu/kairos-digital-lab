export const DRAFT_KEY='kdl.inspection.v1';
export const MAX_ROWS=12;
export const MAX_TITLE=72;
export const MAX_NOTE=240;
export const STATUS=Object.freeze({pending:'未檢',done:'已完成',followup:'待追蹤'});
const draftLimit=19000;

export function newChecklist(){
 return {version:1,title:'',rows:['確認交接待辦','記錄現場觀察'].map((label,i)=>({id:i+1,label,status:'pending',note:''}))};
}

function cleanString(text,max,multiline=false){
 if(typeof text!=='string'||text.length>max||/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(text)) throw Error('文字格式不正確。');
 if(!multiline&&/[\r\n]/u.test(text)) throw Error('標題和項目請勿換行。');
 return multiline?text.replace(/\r\n?/g,'\n'):text;
}

export function validateChecklist(raw){
 const items=raw?.rows;
 if(raw?.version!==1||!Array.isArray(items)||items.length>MAX_ROWS)throw Error('草稿格式不符。');
 const seen=new Set();
 return {version:1,title:cleanString(raw.title,MAX_TITLE),rows:items.map(item=>{
  if(!Number.isSafeInteger(item?.id)||item.id<1||seen.has(item.id)||!Object.hasOwn(STATUS,item.status))throw Error('項目格式不符。');
  seen.add(item.id);
  return {id:item.id,label:cleanString(item.label,MAX_TITLE),status:item.status,note:cleanString(item.note,MAX_NOTE,true)};
 })};
}

export function decodeChecklist(raw){
 if(raw===null)return newChecklist();
 if(typeof raw!=='string'||raw.length>draftLimit)throw Error('草稿過大。');
 return validateChecklist(JSON.parse(raw));
}

export function encodeChecklist(raw){
 const text=JSON.stringify(validateChecklist(raw));
 if(text.length>draftLimit)throw Error('草稿過大。');
 return text;
}

export function buildHandoff(draft){
 const valid=validateChecklist(draft);
 const rows=valid.rows;
 if(rows.some(r=>!r.label.trim()))throw Error('請填寫每個項目的名稱，再產生交接。');
 if(!rows.length)throw Error('請先新增至少一個巡檢項目。');
 const counts=Object.fromEntries(Object.keys(STATUS).map(status=>[status,rows.filter(r=>r.status===status).length]));
 const lines=[valid.title.trim()||'巡檢交接',`已完成 ${counts.done} 項｜待追蹤 ${counts.followup} 項｜未檢 ${counts.pending} 項`];
 for(const group of ['followup','pending','done']){
  const matches=rows.filter(r=>r.status===group);
  if(!matches.length)continue;
  lines.push('',`【${STATUS[group]}】`);
  for(const r of matches){
   lines.push(`・${r.label.trim()}`);
   if(r.note.trim())lines.push(...r.note.trim().split('\n').map(line=>`  ${line}`));
  }
 }
 return lines.join('\n')+'\n';
}
