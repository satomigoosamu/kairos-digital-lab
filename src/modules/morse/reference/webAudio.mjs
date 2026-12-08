// Browser-only backend: uses the schedule supplied by the existing audio controller.
export function webAudio(schedule,{frequency,volume},signal,onScheduled){
  return new Promise((resolve,reject)=>{
    let ctx,master,voices=[],finished=false;
    function finish(error){
      if(finished)return;finished=true;signal.removeEventListener('abort',abort);
      // Disconnect first: silence immediately, even with a pending resume or future note.
      try{master?.disconnect()}catch{}
      for(const {osc,gain} of voices){osc.onended=null;try{osc.stop()}catch{}try{osc.disconnect();gain.disconnect()}catch{}}
      voices=[];try{ctx?.close().catch(()=>{})}catch{}
      error?reject(error):resolve();
    }
    function abort(){finish()}
    signal.addEventListener('abort',abort,{once:true});if(signal.aborted){abort();return}
    (async()=>{
      try{
        const AC=globalThis.AudioContext||globalThis.webkitAudioContext;if(!AC)throw Error('AUDIO_UNAVAILABLE');
        ctx=new AC();await ctx.resume();if(finished||signal.aborted){finish();return}
        if(ctx.state!=='running')throw Error('AUDIO_SUSPENDED');
        master=ctx.createGain();master.gain.value=volume*0.16;master.connect(ctx.destination);
        const start=ctx.currentTime+0.035;let remaining=schedule.events.length;
        for(const e of schedule.events){const osc=ctx.createOscillator(),gain=ctx.createGain();voices.push({osc,gain});osc.frequency.value=frequency;osc.connect(gain);gain.connect(master);const t=start+e.start*schedule.unit,d=e.duration*schedule.unit,ramp=Math.min(.004,d/4);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(1,t+ramp);gain.gain.setValueAtTime(1,t+d-ramp);gain.gain.linearRampToValueAtTime(0,t+d);osc.onended=()=>{if(--remaining===0)finish()};osc.start(t);osc.stop(t+d)}
        // Report the real scheduler boundary, not the button click or a timer.
        onScheduled?.();
      }catch(e){finish(e)}
    })();
  });
}
