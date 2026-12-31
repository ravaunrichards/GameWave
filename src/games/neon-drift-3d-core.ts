export const NEON_TRACK_RADIUS=76, NEON_TRACK_HALF_WIDTH=15, NEON_TRACK_LAPS=3;
export const NEON_DRIFT_BEST_KEY="gamewave.neondrift3d.best";
export type NeonDriveInput={throttle?:boolean;brake?:boolean;left?:boolean;right?:boolean;handbrake?:boolean};
export type NeonDriveTuning={maxSpeed?:number;acceleration?:number;steering?:number;driftMultiplier?:number};
export type NeonDriveState={angle:number;speed:number;lateral:number;yawSlip:number;driftScore:number;totalScore:number;elapsed:number;lap:number;targetLaps:number;lastLapAt:number;bestLap:number;collisions:number;status:"running"|"finished"};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function createNeonDriveState(targetLaps=NEON_TRACK_LAPS):NeonDriveState{return{angle:-Math.PI/2,speed:0,lateral:0,yawSlip:0,driftScore:0,totalScore:0,elapsed:0,lap:1,targetLaps:Math.max(1,Math.min(8,Math.floor(targetLaps))),lastLapAt:0,bestLap:0,collisions:0,status:"running"};}
export function stepNeonDriveState(s:NeonDriveState,i:NeonDriveInput,dt:number,tuning:NeonDriveTuning={}):NeonDriveState{
 if(s.status!=="running")return s;const t=clamp(Number.isFinite(dt)?dt:0,0,.05),steer=(i.left?-1:0)+(i.right?1:0);
 const acceleration=clamp(tuning.acceleration??31,10,60),maxSpeed=clamp(tuning.maxSpeed??190,100,280),steering=clamp(tuning.steering??1,.5,2.5),driftMultiplier=clamp(tuning.driftMultiplier??1,.5,3);
 let speed=clamp(s.speed+((i.throttle?acceleration:0)-(i.brake?58:0)-(i.throttle?0:8))*t,0,maxSpeed);
 const grip=i.handbrake ? 0.34 : 1;
 const yawSlip=clamp(s.yawSlip+steer*t*(1.3+speed/95)*grip*steering-s.yawSlip*t*((i.handbrake ? 0.45 : 2.4)),-1.15,1.15);
 const lateral=clamp(s.lateral+Math.sin(yawSlip)*speed*t*.18-steer*t*speed*.035,-22,22);
 const angle=s.angle+speed/NEON_TRACK_RADIUS/3.6*t,edge=Math.abs(lateral)>NEON_TRACK_HALF_WIDTH-1;
 if(edge)speed*=Math.max(.72,1-1.7*t);
 const drift=speed>42&&Math.abs(yawSlip)>.16&&steer!==0,points=drift?Math.max(2,Math.round(speed*Math.abs(yawSlip)*t*1.7*driftMultiplier)):0;
 const elapsed=s.elapsed+t,oldLap=Math.floor((s.angle+Math.PI/2)/(Math.PI*2)),newLap=Math.floor((angle+Math.PI/2)/(Math.PI*2));
 let lap=s.lap,lastLapAt=s.lastLapAt,bestLap=s.bestLap,status:NeonDriveState["status"]=s.status;
 if(newLap>oldLap){const lapTime=elapsed-lastLapAt;bestLap=bestLap===0?lapTime:Math.min(bestLap,lapTime);lastLapAt=elapsed;lap++;if(lap>s.targetLaps)status="finished";}
 return{...s,angle,speed,lateral,yawSlip,driftScore:points?s.driftScore+points:Math.max(0,s.driftScore-Math.ceil(t*8)),totalScore:s.totalScore+points,elapsed,lap,lastLapAt,bestLap,collisions:s.collisions+(edge&&Math.abs(s.lateral)<=NEON_TRACK_HALF_WIDTH-1?1:0),status};
}