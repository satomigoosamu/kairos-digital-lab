// Keep drag deltas continuous when the pointer crosses the left seam.
export function angleDelta(previous,next){
 return ((next-previous+540)%360)-180;
}

export function mountWheel(wheel,left,right,sparkles){
 let angle=0,drag=null,suppressClick=false;
 function rotate(delta){
  // No automatic motion and no changes to the selected sign.
  angle+=delta;
  wheel.style.setProperty('--wheel-angle',angle+'deg');
 }
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 let sparkleOverride=null;
 function renderSparkles(){
  const on=sparkleOverride??!motion.matches;
  wheel.dataset.sparkles=String(on);
  sparkles.setAttribute('aria-pressed',String(on));
 }
 sparkles.hidden=false;
 renderSparkles();
 motion.addEventListener('change',renderSparkles);
 sparkles.addEventListener('click',()=>{
  sparkleOverride=wheel.dataset.sparkles!=='true';
  renderSparkles();
 });
 const pointAngle=(x,y,cx,cy)=>Math.atan2(y-cy,x-cx)*180/Math.PI;
 wheel.addEventListener('pointerdown',event=>{
  if(drag||!event.isPrimary||event.button!==0)return;
  suppressClick=false;
  const box=wheel.getBoundingClientRect();
  const cx=box.left+box.width/2,cy=box.top+box.height/2;
  if(Math.hypot(event.clientX-cx,event.clientY-cy)<box.width*.17)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,cx,cy,active:false,previous:pointAngle(event.clientX,event.clientY,cx,cy)};
 });
 wheel.addEventListener('pointermove',event=>{
  if(!drag||event.pointerId!==drag.id)return;
  if(!drag.active){
   if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<8)return;
   drag.active=true;
   wheel.dataset.dragging='';
   wheel.setPointerCapture(event.pointerId);
  }
  if(Math.hypot(event.clientX-drag.cx,event.clientY-drag.cy)<25)return;
  const next=pointAngle(event.clientX,event.clientY,drag.cx,drag.cy);
  rotate(angleDelta(drag.previous,next));
  drag.previous=next;
 });
 function end(event){
  if(!drag||event.pointerId!==drag.id)return;
  suppressClick=drag.active;
  drag=null;
  delete wheel.dataset.dragging;
 }
 wheel.addEventListener('pointerup',end);
 wheel.addEventListener('pointercancel',end);
 wheel.addEventListener('pointerleave',event=>{if(drag&&!drag.active)end(event);});
 // Moving implicit touch capture from the button to the wheel also bubbles a lost event.
 wheel.addEventListener('lostpointercapture',event=>{if(event.target===wheel)end(event);});
 wheel.addEventListener('click',event=>{
  if(!suppressClick||event.detail===0)return;
  suppressClick=false;
  event.stopImmediatePropagation();
  event.preventDefault();
 },true);
 left.addEventListener('click',()=>rotate(-30));
 right.addEventListener('click',()=>rotate(30));
 wheel.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  event.preventDefault();
  rotate(event.key==='ArrowLeft'?-30:30);
 });
}
