// Resolution controller uses observed RAF intervals, not a CPU-only timer.
// Separate up/down thresholds and hysteresis avoid reallocating render targets every frame.
export function createFrameBudget({min=.65,max=1,initial=max}={}){
 let scale=initial,ema=0,slow=0,fast=0,cooldown=0;
 return {
   get scale(){return scale;},
   reset(){ema=0;slow=0;fast=0;cooldown=0;},
   observe(ms){
     if(!Number.isFinite(ms)||ms<=0)return null;
     ema=ema?ema*.85+Math.min(ms,1000)*.15:Math.min(ms,1000);
     if(cooldown>0){cooldown--;return null;}
     if(ema>42){slow++;fast=0;}else if(ema<25){fast++;slow=0;}else{slow=fast=0;}
     let next=scale;
     if(slow>=8)next=Math.max(min,Math.round(scale*.84*100)/100);
     else if(fast>=120)next=Math.min(max,Math.round((scale+.08)*100)/100);
     if(next===scale)return null;
     scale=next;slow=fast=0;cooldown=24;return scale;
   }
 };
}
