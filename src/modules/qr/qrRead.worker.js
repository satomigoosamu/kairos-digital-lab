import jsQR from './vendor/jsqr-1.4.0.mjs';
self.onmessage=({data})=>{
  try{
    const scan=jsQR(new Uint8ClampedArray(data.buffer),data.width,data.height,{inversionAttempts:'attemptBoth'});
    const text=typeof scan?.data==='string'&&scan.data.length<=4096?scan.data:'';
    self.postMessage({text});
  }catch{self.postMessage({error:true});}
};
