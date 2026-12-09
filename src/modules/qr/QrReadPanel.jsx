import React,{useEffect,useId,useRef,useState} from 'react';
import {FILE_LIMIT,inspectQrImage,scanSize} from './qrImage.mjs';

const field='min-h-11 w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-base focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700';
const button='inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold dark:border-zinc-700';
const muted='text-sm text-slateink dark:text-zinc-400';

export default function QrReadPanel(){
  const id=useId(), active=useRef(null), output=useRef(null), picker=useRef(null);
  const [name,setName]=useState('');
  const [data,setData]=useState(''),[message,setMessage]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  function stop(){
    const current=active.current;active.current=null;
    if(current){clearTimeout(current.timer);current.worker?.terminate();if(current.url)URL.revokeObjectURL(current.url);}
  }
  useEffect(()=>()=>stop(),[]);
  function finish(job,text,notice,err){
    if(active.current!==job)return;
    stop();setData(text);setMessage(notice);setError(err);setBusy(false);
  }
  async function pick(event){
    const file=event.currentTarget.files?.[0];
    event.currentTarget.value='';
    if(!file)return;
    stop();setName(file.name);setData('');setMessage('正在讀取圖片…');setError('');setBusy(true);
    const job={};active.current=job;
    try{
      if(!file.size||file.size>FILE_LIMIT)throw new Error('請選擇 10 MiB 以內的圖片。');
      const bytes=new Uint8Array(await file.arrayBuffer());
      if(active.current!==job)return;
      const format=inspectQrImage(bytes);
      job.url=URL.createObjectURL(new Blob([bytes],{type:format.type}));
      const image=new Image();image.src=job.url;
      await image.decode();
      if(active.current!==job)return;
      const [width,height]=scanSize(image.naturalWidth,image.naturalHeight);
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      let buffer;
      try{
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        if(!ctx)throw new Error('無法處理這張圖片，請換一張再試。');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.drawImage(image,0,0,width,height);
        buffer=ctx.getImageData(0,0,width,height).data.buffer;
      }finally{canvas.width=0;canvas.height=0;}
      URL.revokeObjectURL(job.url);job.url=null;
      const worker=new Worker(new URL('./qrRead.worker.js',import.meta.url),{type:'module'});
      job.worker=worker;setMessage('正在辨識 QR Code…');
      worker.onmessage=({data:result})=>{
        if(result.error){finish(job,'','','無法辨識，請用清楚一點的圖片再試。');return;}
        if(!result.text){finish(job,'','','沒找到 QR Code。請裁掉背景，保留 QR Code 四周的留白。');return;}
        finish(job,result.text,'已讀取 QR Code。','');
      };
      worker.onerror=()=>finish(job,'','','無法啟動辨識，請重試。');
      job.timer=setTimeout(()=>finish(job,'','','辨識時間過長，請先裁下 QR Code 再試。'),8000);
      worker.postMessage({buffer,width,height},[buffer]);
    }catch(e){finish(job,'','',e?.name==='EncodingError'?'圖片無法開啟，請換一張 PNG 或 JPG。':(e?.message||'無法讀取圖片。'));}
  }
  function cancel(){
    stop();setBusy(false);setMessage('已取消。');setError('');picker.current?.focus();
  }
  async function copy(){
    const target=output.current;
    try{
      await navigator.clipboard.writeText(data);
      if(output.current===target&&target.value===data)setMessage('已複製文字。');
    }catch{
      if(output.current!==target||target.value!==data)return;
      target.focus();target.select();setMessage('文字已選取，請手動複製。');
    }
  }
  return <section aria-labelledby={id+'-title'} className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-obsidian-surface">
    <h2 id={id+'-title'} className="text-base font-semibold">從圖片讀取</h2>
    <p className={muted}>圖片不會上傳。辨識結果只顯示文字，不會開啟網址。</p>
    <div className="relative inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-3 text-sm font-semibold focus-within:outline focus-within:outline-2 focus-within:outline-gold dark:border-zinc-700">
      <label htmlFor={id+'-file'}>選擇 QR Code 圖片</label>
      <input ref={picker} id={id+'-file'} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" onChange={pick}/>
    </div>
    {name&&<p className={muted+' break-all'}>{name}</p>}
    <p className={muted}>支援 PNG、JPG，最多 10 MiB。</p>
    <p className={muted} role="status" aria-label="讀取進度">{message}</p>
    {busy&&<button type="button" className={button} onClick={cancel}>取消讀取</button>}
    {error&&<p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
    {data&&<div className="space-y-2">
      <label className="block text-sm font-medium" htmlFor={id+'-output'}>QR Code 內容</label>
      <textarea ref={output} id={id+'-output'} className={field} value={data} readOnly rows={4} autoCapitalize="off" spellCheck={false}/>
      <button type="button" className={button} onClick={copy}>複製文字</button>
    </div>}
  </section>;
}
