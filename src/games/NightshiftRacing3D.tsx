import { useEffect, useRef, useState } from "react";
import { useGraphicsQuality, type GraphicsPreset } from "../lib/graphics-quality";
import {
  createNightshiftRaceState,
  NIGHTSHIFT_BEST_LAP_KEY,
  NIGHTSHIFT_RACE_MODES,
  NIGHTSHIFT_TRACK_HALF_WIDTH,
  NIGHTSHIFT_TRACK_RADIUS,
  nightshiftProgressForDisplay,
  stepNightshiftRace,
  type NightshiftRaceState,
  type NightshiftMode,
  type NightshiftWeather
} from "./nightshift-racing-core.js";

type Mesh = { positions: WebGLBuffer; normals: WebGLBuffer; count: number };
type Scene = {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  positionLocation: number;
  normalLocation: number;
  mvpLocation: WebGLUniformLocation;
  modelLocation: WebGLUniformLocation;
  colorLocation: WebGLUniformLocation;
  cameraLocation: WebGLUniformLocation;
  fogLocation: WebGLUniformLocation;
  box: Mesh;
  cylinder: Mesh;
  sphere: Mesh;
  road: Mesh;
  centerLine: Mesh;
  innerCurb: Mesh;
  outerCurb: Mesh;
  barriers: Array<{ x: number; z: number; yaw: number; color: [number, number, number] }>;
  stands: Array<{ x: number; z: number; yaw: number; height: number }>;
  trees: Array<{ x: number; z: number; yaw: number }>;
  lights: Array<{ x: number; z: number; yaw: number }>;
  startStripes: Array<{ x: number; z: number; color: [number, number, number] }>;
  cameraPosition: [number, number, number];
  viewProjection: Float32Array;
};
type HeldInput = { left: boolean; right: boolean; throttle: boolean; brake: boolean; nitro: boolean };
type HudState = { speedKph: number; lap: number; lapTarget: number; position: number; lapTime: string; bestLap: string; offTrack: boolean; paused: boolean; finished: boolean; collisions: number; nitroPercent: number; driftScore: number };
type PaintId = "crimson" | "electric-blue" | "graphite" | "pearl" | "racing-green" | "sunset-gold";
type WheelFinishId = "satin-black" | "brushed-silver" | "bronze";
type SpoilerId = "none" | "street" | "track";
type VehicleStyle = { paint: PaintId; wheelFinish: WheelFinishId; spoiler: SpoilerId; engineLevel: number; gripLevel: number; nitroLevel: number };
type RaceSetup = { mode: NightshiftMode; weather: NightshiftWeather };
const RACE_SETUP_KEY = "gamewave:nightshift-race-setup:v1";
type VehicleCustomization = { wheelColor: [number, number, number]; spoiler: SpoilerId };
const VEHICLE_STYLE_KEY = "gamewave:nightshift-vehicle-style:v1";
const VEHICLE_PAINTS: { id: PaintId; label: string; color: [number, number, number] }[] = [
  { id: "crimson", label: "Crimson", color: [0.79, 0.13, 0.12] },
  { id: "electric-blue", label: "Electric Blue", color: [0.08, 0.35, 0.91] },
  { id: "graphite", label: "Graphite", color: [0.19, 0.22, 0.27] },
  { id: "pearl", label: "Pearl", color: [0.82, 0.85, 0.88] },
  { id: "racing-green", label: "Racing Green", color: [0.06, 0.36, 0.22] },
  { id: "sunset-gold", label: "Sunset Gold", color: [0.88, 0.52, 0.12] }
];
const WHEEL_FINISHES: { id: WheelFinishId; label: string; color: [number, number, number] }[] = [
  { id: "satin-black", label: "Satin black", color: [0.035, 0.043, 0.052] },
  { id: "brushed-silver", label: "Brushed silver", color: [0.63, 0.68, 0.73] },
  { id: "bronze", label: "Bronze", color: [0.48, 0.28, 0.13] }
];
const SPOILER_OPTIONS: { id: SpoilerId; label: string }[] = [
  { id: "none", label: "No spoiler" },
  { id: "street", label: "Street ducktail" },
  { id: "track", label: "Track wing" }
];
function readVehicleStyle(): VehicleStyle {
  const fallback: VehicleStyle = { paint: "crimson", wheelFinish: "satin-black", spoiler: "none", engineLevel: 0, gripLevel: 0, nitroLevel: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(VEHICLE_STYLE_KEY) ?? "null") as Partial<VehicleStyle> | null;
    return {
      paint: VEHICLE_PAINTS.find(item => item.id === saved?.paint)?.id ?? fallback.paint,
      wheelFinish: WHEEL_FINISHES.find(item => item.id === saved?.wheelFinish)?.id ?? fallback.wheelFinish,
      spoiler: SPOILER_OPTIONS.find(item => item.id === saved?.spoiler)?.id ?? fallback.spoiler,
      engineLevel: clamp(Number(saved?.engineLevel) || 0, 0, 3),
      gripLevel: clamp(Number(saved?.gripLevel) || 0, 0, 3),
      nitroLevel: clamp(Number(saved?.nitroLevel) || 0, 0, 3)
    };
  } catch {
    return fallback;
  }
}
function readRaceSetup(): RaceSetup {
  try {
    const saved = JSON.parse(localStorage.getItem(RACE_SETUP_KEY) ?? "null") as Partial<RaceSetup> | null;
    return { mode: saved?.mode === "sprint" || saved?.mode === "endurance" ? saved.mode : "circuit", weather: saved?.weather === "wet" ? "wet" : "dry" };
  } catch { return { mode: "circuit", weather: "dry" }; }
}
function paintFor(id: PaintId) { return VEHICLE_PAINTS.find(item => item.id === id) ?? VEHICLE_PAINTS[0]; }
function wheelFinishFor(id: WheelFinishId) { return WHEEL_FINISHES.find(item => item.id === id) ?? WHEEL_FINISHES[0]; }

const TAU = Math.PI * 2;
const START_ANGLE = -Math.PI / 2;
const SKY: [number, number, number] = [0.40, 0.56, 0.68];
const GREEN: [number, number, number] = [0.10, 0.23, 0.16];
const ROAD: [number, number, number] = [0.105, 0.12, 0.135];

function clamp(value: number, min: number, max: number) { return Math.max(min, Math.min(max, value)); }
function identity(): Float32Array {
  return new Float32Array([1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]);
}
function multiply(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) {
    for (let row = 0; row < 4; row += 1) {
      out[col * 4 + row] =
        a[row] * b[col * 4] +
        a[4 + row] * b[col * 4 + 1] +
        a[8 + row] * b[col * 4 + 2] +
        a[12 + row] * b[col * 4 + 3];
    }
  }
  return out;
}
function translation(x: number, y: number, z: number): Float32Array {
  const m = identity(); m[12] = x; m[13] = y; m[14] = z; return m;
}
function rotationY(angle: number): Float32Array {
  const c = Math.cos(angle), s = Math.sin(angle);
  return new Float32Array([c,0,-s,0, 0,1,0,0, s,0,c,0, 0,0,0,1]);
}
function rotationZ(angle: number): Float32Array {
  const c = Math.cos(angle), s = Math.sin(angle);
  return new Float32Array([c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1]);
}
function scaling(x: number, y: number, z: number): Float32Array {
  return new Float32Array([x,0,0,0, 0,y,0,0, 0,0,z,0, 0,0,0,1]);
}
function modelMatrix(x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number): Float32Array {
  return multiply(translation(x, y, z), multiply(rotationY(yaw), scaling(sx, sy, sz)));
}
function normalize(v: [number, number, number]): [number, number, number] {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}
function lookAt(eye: [number, number, number], target: [number, number, number]): Float32Array {
  const z = normalize([eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]]);
  const x = normalize([z[2], 0, -z[0]]);
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]),
    -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]),
    -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]), 1
  ]);
}
function perspective(fovy: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
  return new Float32Array([
    f / aspect,0,0,0, 0,f,0,0,
    0,0,(far + near) * nf,-1,
    0,0,2 * far * near * nf,0
  ]);
}

function createMesh(gl: WebGLRenderingContext, positions: number[], normals: number[]): Mesh {
  const p = gl.createBuffer(), n = gl.createBuffer();
  if (!p || !n) throw new Error("The browser could not allocate the Nightshift 3D scene buffers.");
  gl.bindBuffer(gl.ARRAY_BUFFER, p);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, n);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  return { positions: p, normals: n, count: positions.length / 3 };
}
function addTriangle(
  positions: number[], normals: number[],
  a: number[], b: number[], c: number[], normal: number[]
) {
  for (const point of [a, b, c]) {
    positions.push(point[0], point[1], point[2]);
    normals.push(normal[0], normal[1], normal[2]);
  }
}
function createBox(gl: WebGLRenderingContext): Mesh {
  const p: number[] = [], n: number[] = [];
  const faces = [
    { normal:[0,0,1], points:[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]] },
    { normal:[0,0,-1], points:[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]] },
    { normal:[1,0,0], points:[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5]] },
    { normal:[-1,0,0], points:[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5]] },
    { normal:[0,1,0], points:[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]] },
    { normal:[0,-1,0], points:[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]] }
  ];
  for (const face of faces) {
    const q = face.points;
    addTriangle(p,n,q[0],q[1],q[2],face.normal);
    addTriangle(p,n,q[0],q[2],q[3],face.normal);
  }
  return createMesh(gl,p,n);
}
function createCylinder(gl: WebGLRenderingContext, segments = 18): Mesh {
  const p: number[] = [], n: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = i / segments * TAU, b = (i + 1) / segments * TAU;
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const va = [ca,-.5,sa], vb = [cb,-.5,sb], vc = [cb,.5,sb], vd = [ca,.5,sa];
    addTriangle(p,n,va,vb,vc,[ca,0,sa]); addTriangle(p,n,va,vc,vd,[ca,0,sa]);
    addTriangle(p,n,[0,.5,0],vd,vc,[0,1,0]);
    addTriangle(p,n,[0,-.5,0],vb,va,[0,-1,0]);
  }
  return createMesh(gl,p,n);
}
function createSphere(gl: WebGLRenderingContext, rings = 10, segments = 14): Mesh {
  const p: number[] = [], n: number[] = [];
  for (let y = 0; y < rings; y += 1) {
    const v0 = y / rings * Math.PI, v1 = (y + 1) / rings * Math.PI;
    for (let x = 0; x < segments; x += 1) {
      const u0 = x / segments * TAU, u1 = (x + 1) / segments * TAU;
      const point = (v: number, u: number) => [Math.sin(v) * Math.cos(u), Math.cos(v), Math.sin(v) * Math.sin(u)];
      const a=point(v0,u0), b=point(v0,u1), c=point(v1,u1), d=point(v1,u0);
      addTriangle(p,n,a,b,c,a); addTriangle(p,n,a,c,d,a);
    }
  }
  return createMesh(gl,p,n);
}
function createRing(gl: WebGLRenderingContext, inner: number, outer: number, y: number, segments = 220): Mesh {
  const p: number[] = [], n: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a = i / segments * TAU, b = (i + 1) / segments * TAU;
    const ia=[Math.cos(a)*inner,y,Math.sin(a)*inner], oa=[Math.cos(a)*outer,y,Math.sin(a)*outer];
    const ib=[Math.cos(b)*inner,y,Math.sin(b)*inner], ob=[Math.cos(b)*outer,y,Math.sin(b)*outer];
    addTriangle(p,n,ia,oa,ob,[0,1,0]); addTriangle(p,n,ia,ob,ib,[0,1,0]);
  }
  return createMesh(gl,p,n);
}
function shader(gl: WebGLRenderingContext, kind: number, source: string): WebGLShader {
  const result = gl.createShader(kind);
  if (!result) throw new Error("The Nightshift rendering engine could not create a shader.");
  gl.shaderSource(result,source); gl.compileShader(result);
  if (!gl.getShaderParameter(result,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(result) || "Shader compilation failed.");
  return result;
}
function createScene(gl: WebGLRenderingContext): Scene {
  const vs = shader(gl,gl.VERTEX_SHADER,`
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    uniform mat4 uMvp;
    uniform mat4 uModel;
    uniform vec3 uCameraPosition;
    varying vec3 vNormal;
    varying float vDistance;
    void main() {
      vec4 worldPosition = uModel * vec4(aPosition, 1.0);
      vNormal = normalize(mat3(uModel) * aNormal);
      vDistance = distance(worldPosition.xyz, uCameraPosition);
      gl_Position = uMvp * vec4(aPosition, 1.0);
    }`);
  const fs = shader(gl,gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform vec4 uColor;
    uniform vec3 uFogColor;
    varying vec3 vNormal;
    varying float vDistance;
    void main() {
      vec3 normal = normalize(vNormal);
      vec3 lightDirection = normalize(vec3(-0.42, 0.84, 0.34));
      float diffuse = max(dot(normal, lightDirection), 0.0);
      float illumination = 0.34 + diffuse * 0.72;
      float fog = smoothstep(185.0, 270.0, vDistance);
      vec3 lit = uColor.rgb * illumination;
      gl_FragColor = vec4(mix(lit, uFogColor, fog), uColor.a);
    }`);
  const program=gl.createProgram();
  if(!program) throw new Error("The browser could not create the Nightshift graphics program.");
  gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)||"Graphics program linking failed.");
  gl.useProgram(program);
  const positionLocation=gl.getAttribLocation(program,"aPosition");
  const normalLocation=gl.getAttribLocation(program,"aNormal");
  const mvpLocation=gl.getUniformLocation(program,"uMvp");
  const modelLocation=gl.getUniformLocation(program,"uModel");
  const colorLocation=gl.getUniformLocation(program,"uColor");
  const cameraLocation=gl.getUniformLocation(program,"uCameraPosition");
  const fogLocation=gl.getUniformLocation(program,"uFogColor");
  if(!mvpLocation||!modelLocation||!colorLocation||!cameraLocation||!fogLocation) throw new Error("Nightshift shader uniforms are unavailable.");
  const barriers=[] as Scene["barriers"], stands=[] as Scene["stands"], trees=[] as Scene["trees"], lights=[] as Scene["lights"];
  const startStripes=[] as Scene["startStripes"];
  for(let i=0;i<72;i+=1){
    const a=i/72*TAU;
    for(const radius of [138,82]){
      barriers.push({x:Math.cos(a)*radius,z:Math.sin(a)*radius,yaw:Math.PI-a,color:i%6<3?[0.82,0.82,0.78]:[0.18,0.21,0.24]});
    }
  }
  for(let i=0;i<26;i+=1){
    const a=i/26*TAU;
    stands.push({x:Math.cos(a)*164,z:Math.sin(a)*164,yaw:Math.PI-a,height:10+(i%4)*1.2});
    if(i%2===0) trees.push({x:Math.cos(a+0.09)*178,z:Math.sin(a+0.09)*178,yaw:a});
    if(i%5===0) lights.push({x:Math.cos(a)*145,z:Math.sin(a)*145,yaw:a});
  }
  for(let i=0;i<14;i+=1) startStripes.push({x:-12+i*1.85,z:-NIGHTSHIFT_TRACK_RADIUS,color:i%2?[0.94,0.94,0.91]:[0.04,0.05,0.07]});
  return {
    gl,program,positionLocation,normalLocation,mvpLocation,modelLocation,colorLocation,cameraLocation,fogLocation,
    box:createBox(gl),cylinder:createCylinder(gl),sphere:createSphere(gl),
    road:createRing(gl,NIGHTSHIFT_TRACK_RADIUS-NIGHTSHIFT_TRACK_HALF_WIDTH,NIGHTSHIFT_TRACK_RADIUS+NIGHTSHIFT_TRACK_HALF_WIDTH,0.12),
    centerLine:createRing(gl,NIGHTSHIFT_TRACK_RADIUS-.16,NIGHTSHIFT_TRACK_RADIUS+.16,0.14),
    innerCurb:createRing(gl,NIGHTSHIFT_TRACK_RADIUS-NIGHTSHIFT_TRACK_HALF_WIDTH-3,NIGHTSHIFT_TRACK_RADIUS-NIGHTSHIFT_TRACK_HALF_WIDTH+.6,0.16),
    outerCurb:createRing(gl,NIGHTSHIFT_TRACK_RADIUS+NIGHTSHIFT_TRACK_HALF_WIDTH-.6,NIGHTSHIFT_TRACK_RADIUS+NIGHTSHIFT_TRACK_HALF_WIDTH+3,0.16),
    barriers,stands,trees,lights,startStripes,cameraPosition:[0,0,0],viewProjection:identity()
  };
}
function drawMesh(scene: Scene, mesh: Mesh, model: Float32Array, color: [number,number,number], alpha=1) {
  const gl=scene.gl;
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.positions);
  gl.enableVertexAttribArray(scene.positionLocation);
  gl.vertexAttribPointer(scene.positionLocation,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,mesh.normals);
  gl.enableVertexAttribArray(scene.normalLocation);
  gl.vertexAttribPointer(scene.normalLocation,3,gl.FLOAT,false,0,0);
  gl.uniformMatrix4fv(scene.modelLocation,false,model);
  gl.uniformMatrix4fv(scene.mvpLocation,false,multiply(scene.viewProjection,model));
  gl.uniform4f(scene.colorLocation,color[0],color[1],color[2],alpha);
  gl.drawArrays(gl.TRIANGLES,0,mesh.count);
}
function worldPoint(angle:number, radius:number, y=0):[number,number,number] {
  return [Math.cos(angle)*radius,y,Math.sin(angle)*radius];
}
function drawBox(scene:Scene,x:number,y:number,z:number,yaw:number,sx:number,sy:number,sz:number,color:[number,number,number]) {
  drawMesh(scene,scene.box,modelMatrix(x,y,z,yaw,sx,sy,sz),color);
}
function localPoint(x:number,z:number,yaw:number):[number,number] {
  return [Math.cos(yaw)*x+Math.sin(yaw)*z,-Math.sin(yaw)*x+Math.cos(yaw)*z];
}
function drawCar(scene:Scene,x:number,z:number,angle:number,lateral:number,color:[number,number,number],speed=0,isPlayer=false,customization?:VehicleCustomization) {
  const radius=NIGHTSHIFT_TRACK_RADIUS+lateral;
  const carX=x+Math.cos(angle)*radius, carZ=z+Math.sin(angle)*radius;
  const yaw=Math.PI-angle;
  const part=(lx:number,ly:number,lz:number,sx:number,sy:number,sz:number,c:[number,number,number])=>{
    const [ox,oz]=localPoint(lx,lz,yaw);
    drawBox(scene,carX+ox,ly,carZ+oz,yaw,sx,sy,sz,c);
  };
  part(0,.65,0,2.0,.76,4.25,color);
  part(0,.91,-1.28,1.8,.32,1.28,[color[0]*.82,color[1]*.82,color[2]*.82]);
  part(0,1.22,.28,1.55,.78,1.86,[0.055,0.095,0.13]);
  part(0,1.25,-.34,1.42,.51,.74,[0.11,0.19,0.25]);
  part(0,.88,1.92,1.72,.23,.34,[0.12,0.13,0.15]);
  part(0,.58,-2.13,1.6,.22,.16,[0.82,0.89,0.94]);
  part(0,.57,2.14,1.55,.22,.16,[0.86,0.08,0.09]);
  for(const side of [-1,1]){
    for(const front of [-1,1]){
      const [wx,wz]=localPoint(side*.99,front*1.34,yaw);
      const wheelModel=multiply(translation(carX+wx,.46,carZ+wz),multiply(rotationY(yaw),multiply(rotationZ(Math.PI/2),scaling(.46,.29,.46))));
      drawMesh(scene,scene.cylinder,wheelModel,customization?.wheelColor ?? [.035,.043,.05]);
      part(side*.99,.64,front*1.34,.08,.21,.58,[.63,.68,.72]);
    }
  }
  if(customization?.spoiler==="street"){
    part(0,1.08,1.68,1.95,.13,.42,[color[0]*.46,color[1]*.46,color[2]*.46]);
  }else if(customization?.spoiler==="track"){
    const wing=[.075,.085,.10] as [number,number,number];
    part(-.64,1.17,1.62,.12,.46,.14,wing);
    part(.64,1.17,1.62,.12,.46,.14,wing);
    part(0,1.43,1.72,2.28,.14,.42,wing);
  }
  if(isPlayer && speed>48){
    part(-.63,.52,-2.22,.24,.08,.12,[1,.33,.06]);
    part(.63,.52,-2.22,.24,.08,.12,[1,.33,.06]);
  }
}
function renderScene(scene:Scene,state:NightshiftRaceState,canvas:HTMLCanvasElement,quality:GraphicsPreset,vehicleStyle:VehicleStyle) {
  const gl=scene.gl;
  const playerAngle=state.angle;
  const radius=NIGHTSHIFT_TRACK_RADIUS+state.lateral;
  const px=Math.cos(playerAngle)*radius,pz=Math.sin(playerAngle)*radius;
  const tangent=[-Math.sin(playerAngle),Math.cos(playerAngle)];
  const eye:[number,number,number]=[px+tangent[0]*19,8.4,pz+tangent[1]*19];
  const target:[number,number,number]=[px-tangent[0]*7,1.5,pz-tangent[1]*7];
  scene.cameraPosition=eye;
  const projection=perspective(Math.PI/3,canvas.width/Math.max(1,canvas.height),.5,520);
  scene.viewProjection=multiply(projection,lookAt(eye,target));
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.clearColor(SKY[0],SKY[1],SKY[2],1);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.useProgram(scene.program);
  gl.uniform3f(scene.cameraLocation,eye[0],eye[1],eye[2]);
  gl.uniform3f(scene.fogLocation,SKY[0],SKY[1],SKY[2]);
  drawBox(scene,0,-.4,0,0,520,1,520,GREEN);
  drawMesh(scene,scene.road,identity(),ROAD);
  drawMesh(scene,scene.centerLine,identity(),[.68,.69,.66]);
  drawMesh(scene,scene.innerCurb,identity(),[.70,.12,.13]);
  drawMesh(scene,scene.outerCurb,identity(),[.74,.13,.14]);
  const barrierStep = quality === "low" ? 2 : 1;
  for(let i=0;i<scene.barriers.length;i+=barrierStep){
    const item=scene.barriers[i];
    drawBox(scene,item.x,.75,item.z,item.yaw,2.2,1.45,5.3,item.color);
  }
  const standStep = quality === "high" ? 1 : quality === "balanced" ? 2 : 4;
  for(let i=0;i<scene.stands.length;i+=standStep){
    const item=scene.stands[i];
    drawBox(scene,item.x,item.height/2,item.z,item.yaw,15,item.height,10,i%2?[.19,.23,.27]:[.25,.28,.31]);
    drawBox(scene,item.x,item.height+.5,item.z,item.yaw,15,.9,10,[.72,.73,.69]);
  }
  const treeStep = quality === "high" ? 1 : 2;
  if(quality !== "low") for(let i=0;i<scene.trees.length;i+=treeStep){
    const item=scene.trees[i];
    drawMesh(scene,scene.cylinder,modelMatrix(item.x,2.4,item.z,item.yaw,1.2,4.8,1.2),[.25,.16,.09]);
    drawMesh(scene,scene.sphere,modelMatrix(item.x,5.3,item.z,item.yaw,6.8,8,6.8),[.075,.25,.13]);
  }
  const lightStep = quality === "high" ? 1 : scene.lights.length + 1;
  for(let i=0;i<scene.lights.length;i+=lightStep){
    const item=scene.lights[i];
    drawMesh(scene,scene.cylinder,modelMatrix(item.x,9,item.z,item.yaw,.55,18,.55),[.22,.26,.29]);
    drawBox(scene,item.x,18,item.z,item.yaw,4,.45,1.1,[.88,.86,.67]);
  }
  const stripeStep = quality === "high" ? 1 : quality === "balanced" ? 2 : 4;
  for(let i=0;i<scene.startStripes.length;i+=stripeStep){const stripe=scene.startStripes[i];drawBox(scene,stripe.x,.22,stripe.z,0,1.8,.035,2.4,stripe.color);}
  const rivalColors=state.opponents.map(op=>op.color);
  for(let i=0;i<state.opponents.length;i+=1){
    const opponent=state.opponents[i];
    const angle=START_ANGLE+opponent.progress*TAU;
    drawCar(scene,0,0,angle,opponent.lateral,rivalColors[i],opponent.speed,false);
  }
  const selectedPaint=paintFor(vehicleStyle.paint);
  const selectedWheels=wheelFinishFor(vehicleStyle.wheelFinish);
  drawCar(scene,0,0,playerAngle,state.lateral,selectedPaint.color,state.speed,true,{wheelColor:selectedWheels.color,spoiler:vehicleStyle.spoiler});
  if(quality==="high"){
    for(let i=0;i<12;i+=1){
      const a=i/12*TAU+0.18;
      const p=worldPoint(a,151,1);
      drawBox(scene,p[0],.6,p[2],Math.PI-a,2,.55,7,[.82,.83,.79]);
    }
  }
}
function formatTime(seconds:number) {
  if(!Number.isFinite(seconds)||seconds<=0) return "--:--.---";
  const mins=Math.floor(seconds/60),secs=seconds%60;
  return String(mins).padStart(2,"0")+":"+secs.toFixed(3).padStart(6,"0");
}
function readBestLap() {
  try { const value=Number(localStorage.getItem(NIGHTSHIFT_BEST_LAP_KEY)); return Number.isFinite(value)&&value>0?value:0; }
  catch { return 0; }
}
function toHud(state:NightshiftRaceState):HudState {
  const value=nightshiftProgressForDisplay(state);
  return {
    speedKph:value.speedKph,lap:value.lap,position:value.position,
    lapTime:formatTime(state.lapElapsed),bestLap:formatTime(state.bestLap),
    offTrack:value.offTrack,paused:state.paused,finished:value.completed,collisions:state.collisions,
    lapTarget:value.lapTarget,nitroPercent:value.nitroPercent,driftScore:value.driftScore
  };
}

export default function NightshiftRacing3D({ onUseClassic }: { onUseClassic: () => void }) {
  const canvasRef=useRef<HTMLCanvasElement>(null);
  const stateRef=useRef<NightshiftRaceState>(createNightshiftRaceState(readBestLap(),readRaceSetup(),readVehicleStyle()));
  const heldRef=useRef<HeldInput>({left:false,right:false,throttle:false,brake:false,nitro:false});
  const keysRef=useRef(new Set<string>());
  const sensitivityRef=useRef(1);
  const bestRef=useRef(readBestLap());
  const [hud,setHud]=useState<HudState>(()=>toHud(stateRef.current));
  const graphicsQuality=useGraphicsQuality();
  const graphicsProfileRef=useRef(graphicsQuality.profile);
  graphicsProfileRef.current=graphicsQuality.profile;
  const [sensitivity,setSensitivity]=useState(1);
  const [renderError,setRenderError]=useState("");
  const [showSettings,setShowSettings]=useState(false);
  const [showGarage,setShowGarage]=useState(false);
  const [showRaceSetup,setShowRaceSetup]=useState(false);
  const [raceSetup,setRaceSetup]=useState<RaceSetup>(()=>readRaceSetup());
  const [vehicleStyle,setVehicleStyle]=useState<VehicleStyle>(()=>readVehicleStyle());
  const vehicleStyleRef=useRef(vehicleStyle);

  useEffect(()=>{ sensitivityRef.current=sensitivity; try{localStorage.setItem("gamewave:nightshift-steering-sensitivity:v1",String(sensitivity));}catch{} },[sensitivity]);
  useEffect(()=>{
    try{localStorage.setItem(RACE_SETUP_KEY,JSON.stringify(raceSetup));}catch{}
  },[raceSetup]);
  useEffect(()=>{
    vehicleStyleRef.current=vehicleStyle;
    try{localStorage.setItem(VEHICLE_STYLE_KEY,JSON.stringify(vehicleStyle));}catch{}
  },[vehicleStyle]);
  useEffect(()=>{
    try{
      const saved=Number(localStorage.getItem("gamewave:nightshift-steering-sensitivity:v1"));
      if(Number.isFinite(saved)&&saved>=.5&&saved<=1.8) setSensitivity(saved);
      const savedQuality=localStorage.getItem("gamewave:nightshift-graphics-quality:v1");
      const sharedMode=localStorage.getItem("gamewave.graphics-quality-mode.v1");
      if(!sharedMode&&(savedQuality==="low"||savedQuality==="high")) graphicsQuality.setMode(savedQuality);
    }catch{}
  },[]);
  useEffect(()=>{
    const canvas=canvasRef.current;
    if(!canvas) return;
    let scene:Scene;
    let animation=0;
    let active=true;
    let lastFrame=performance.now();
    let hudAccumulator=0;
    let savedBest=bestRef.current;
    try{
      const gl=canvas.getContext("webgl",{alpha:false,antialias:true,powerPreference:graphicsProfileRef.current.powerPreference});
      if(!gl) throw new Error("This browser does not provide WebGL. Try an updated browser or use the original 2D version.");
      scene=createScene(gl);
      setRenderError("");
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      const resize=()=>{
        const rect=canvas.getBoundingClientRect();
        const activeProfile=graphicsProfileRef.current;
        const ratio=Math.max(.5,Math.min(window.devicePixelRatio||1,activeProfile.maxDpr)*activeProfile.renderScale);
        const width=Math.max(1,Math.floor(rect.width*ratio));
        const height=Math.max(1,Math.floor(rect.height*ratio));
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
      };
      const onKeyDown=(event:KeyboardEvent)=>{
        const key=event.key.toLowerCase();
        if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) event.preventDefault();
        keysRef.current.add(key);
        if((key==="p"||key==="escape")&&!event.repeat) stateRef.current.paused=!stateRef.current.paused;
        if(key==="r"&&!event.repeat){stateRef.current=createNightshiftRaceState(bestRef.current,readRaceSetup(),readVehicleStyle());}
      };
      const onKeyUp=(event:KeyboardEvent)=>{keysRef.current.delete(event.key.toLowerCase());};
      const onBlur=()=>{keysRef.current.clear();heldRef.current={left:false,right:false,throttle:false,brake:false,nitro:false};stateRef.current.paused=true;};
      const onContextLost=(event:Event)=>{event.preventDefault();setRenderError("3D graphics paused because the browser lost its WebGL context. Reload the game or switch to the original 2D version.");};
      window.addEventListener("keydown",onKeyDown);
      window.addEventListener("keyup",onKeyUp);
      window.addEventListener("blur",onBlur);
      canvas.addEventListener("webglcontextlost",onContextLost,false);
      const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
      resizeObserver?.observe(canvas);
      window.addEventListener("resize",resize);
      const onGraphicsQualityChange=()=>resize();
      window.addEventListener("gamewave:graphics-quality-change",onGraphicsQualityChange);
      resize();

      const frame=(now:number)=>{
        if(!active) return;
        const dt=Math.min((now-lastFrame)/1000,.05);
        lastFrame=now;
        const keys=keysRef.current;
        const held=heldRef.current;
        let steer=(keys.has("arrowright")||keys.has("d")||held.right?1:0)-(keys.has("arrowleft")||keys.has("a")||held.left?1:0);
        let throttle=(keys.has("arrowup")||keys.has("w")||held.throttle)?1:0;
        let brake=(keys.has("arrowdown")||keys.has("s")||held.brake)?1:0;
        let nitro=keys.has(" ")||held.nitro;
        try{
          const pad=Array.from(navigator.getGamepads?.()??[]).find(Boolean);
          if(pad){
            const axis=pad.axes?.[0]??0;
            if(Math.abs(axis)>.14) steer=clamp(axis,-1,1);
            const t=pad.buttons?.[7]?.value??(pad.buttons?.[7]?.pressed?1:0);
            const b=pad.buttons?.[6]?.value??(pad.buttons?.[6]?.pressed?1:0);
            throttle=Math.max(throttle,t);
            brake=Math.max(brake,b);
            nitro=nitro||Boolean(pad.buttons?.[0]?.pressed);
          }
        }catch{}
        stepNightshiftRace(stateRef.current,{steer,throttle,brake,nitro},dt,sensitivityRef.current);
        const state=stateRef.current;
        if(state.bestLap>0&&(!savedBest||state.bestLap<savedBest)){
          savedBest=state.bestLap;bestRef.current=savedBest;
          try{localStorage.setItem(NIGHTSHIFT_BEST_LAP_KEY,String(savedBest));}catch{}
        }
        renderScene(scene,state,canvas,graphicsProfileRef.current.preset,vehicleStyleRef.current);
        hudAccumulator+=dt;
        if(hudAccumulator>.09){hudAccumulator=0;setHud(toHud(state));}
        animation=requestAnimationFrame(frame);
      };
      animation=requestAnimationFrame(frame);
      return ()=>{
        active=false;cancelAnimationFrame(animation);
        resizeObserver?.disconnect();
        window.removeEventListener("resize",resize);
        window.removeEventListener("gamewave:graphics-quality-change",onGraphicsQualityChange);
        window.removeEventListener("keydown",onKeyDown);
        window.removeEventListener("keyup",onKeyUp);
        window.removeEventListener("blur",onBlur);
        canvas.removeEventListener("webglcontextlost",onContextLost);
        const gl=scene.gl;
        for(const mesh of [scene.box,scene.cylinder,scene.sphere,scene.road,scene.centerLine,scene.innerCurb,scene.outerCurb]){
          gl.deleteBuffer(mesh.positions);gl.deleteBuffer(mesh.normals);
        }
      };
    }catch(error){
      setRenderError(error instanceof Error?error.message:"Nightshift Racing could not initialize its 3D renderer.");
      return;
    }
  },[]);

  function restart(){
    stateRef.current=createNightshiftRaceState(bestRef.current,raceSetup,vehicleStyle);
    setHud(toHud(stateRef.current));
  }
  function setHeld(key:keyof HeldInput,value:boolean){
    heldRef.current={...heldRef.current,[key]:value};
  }
  function updateVehicleStyle<K extends keyof VehicleStyle>(key:K,value:VehicleStyle[K]){
    setVehicleStyle(previous=>({...previous,[key]:value}));
  }

  return <section className="nightshift3d" aria-label="Nightshift Racing 3D gameplay" data-graphics-quality={graphicsQuality.profile.preset}>
    <div className="nightshift3d-topline">
      <div><span className="nightshift3d-kicker">GAMEWAVE ORIGINAL · 3D RACING VERTICAL SLICE</span><strong>NIGHTSHIFT RACING</strong><small>{NIGHTSHIFT_RACE_MODES[raceSetup.mode].label} · {raceSetup.weather === "wet" ? "Wet surface" : "Dry surface"} · AI rivals</small></div>
      <div className="nightshift3d-actions">
        <button type="button" onClick={()=>setShowGarage(value=>!value)} aria-expanded={showGarage}>Garage</button>
        <button type="button" onClick={()=>setShowRaceSetup(value=>!value)} aria-expanded={showRaceSetup}>Race</button>
        <button type="button" onClick={()=>setShowSettings(value=>!value)} aria-expanded={showSettings}>Settings</button>
        <button type="button" onClick={()=>{stateRef.current.paused=!stateRef.current.paused;setHud(toHud(stateRef.current));}}>{hud.paused?"Resume":"Pause"}</button>
        <button type="button" onClick={restart}>Restart</button>
        <button type="button" onClick={onUseClassic}>Classic 2D</button>
      </div>
    </div>
    <div className="nightshift3d-stage">
      <canvas ref={canvasRef} data-car-paint={vehicleStyle.paint} data-wheel-finish={vehicleStyle.wheelFinish} data-spoiler={vehicleStyle.spoiler} data-engine-level={vehicleStyle.engineLevel} data-grip-level={vehicleStyle.gripLevel} data-nitro-level={vehicleStyle.nitroLevel} data-race-mode={hud.lapTarget===1?"sprint":hud.lapTarget===5?"endurance":"circuit"} data-weather={raceSetup.weather} data-nitro-percent={hud.nitroPercent} aria-label="Interactive 3D night racing circuit" />
      <div className="nightshift3d-hud" aria-live="polite">
        <div className="nightshift3d-speed"><strong>{hud.speedKph}</strong><span>KM/H</span></div>
        <div className="nightshift3d-stats"><span>POSITION <b>{hud.position}/4</b></span><span>LAP <b>{hud.lap}/{hud.lapTarget}</b></span><span>TIME <b>{hud.lapTime}</b></span><span>BEST <b>{hud.bestLap}</b></span><span>DRIFT <b>{hud.driftScore.toLocaleString()}</b></span></div>
        <div className="nightshift3d-nitro"><span>NITRO <b>{hud.nitroPercent}%</b></span><i><span style={{width: hud.nitroPercent + "%"}}/></i></div>
      </div>
      {hud.offTrack&&<div className="nightshift3d-alert">OFF TRACK · REDUCED GRIP</div>}
      {hud.collisions>0&&<div className="nightshift3d-collision">CONTACTS {hud.collisions}</div>}
      {hud.paused&&!hud.finished&&<div className="nightshift3d-overlay"><strong>PAUSED</strong><button type="button" onClick={()=>{stateRef.current.paused=false;setHud(toHud(stateRef.current));}}>Resume race</button></div>}
      {hud.finished&&<div className="nightshift3d-overlay"><strong>RACE COMPLETE</strong><span>Finish position: {hud.position}/4</span><span>Best lap: {hud.bestLap}</span><button type="button" onClick={restart}>Race again</button></div>}
      {renderError&&<div className="nightshift3d-overlay nightshift3d-error"><strong>3D renderer unavailable</strong><span>{renderError}</span><button type="button" onClick={onUseClassic}>Launch classic 2D game</button></div>}
    </div>
    {showRaceSetup&&<div className="nightshift3d-race-setup" aria-label="Race event setup">
      <label><span>Race event</span><select aria-label="Race event" value={raceSetup.mode} onChange={event=>setRaceSetup(previous=>({...previous,mode:event.target.value as NightshiftMode}))}>{Object.entries(NIGHTSHIFT_RACE_MODES).map(([id,mode])=><option key={id} value={id}>{mode.label} · {mode.laps} lap{mode.laps===1?"":"s"}</option>)}</select></label>
      <label><span>Track conditions</span><select aria-label="Track conditions" value={raceSetup.weather} onChange={event=>setRaceSetup(previous=>({...previous,weather:event.target.value as NightshiftWeather}))}><option value="dry">Dry asphalt</option><option value="wet">Wet asphalt</option></select></label>
      <p>Wet asphalt reduces grip and braking response. Choose an event and restart to apply it.</p>
      <button type="button" onClick={()=>{stateRef.current=createNightshiftRaceState(bestRef.current,raceSetup,vehicleStyle);setHud(toHud(stateRef.current));setShowRaceSetup(false);}}>Apply event & restart</button>
    </div>}
    {showGarage&&<div className="nightshift3d-garage" aria-label="Vehicle garage">
      <div className="nightshift3d-garage-paints">
        <strong>BODY PAINT</strong>
        <div className="nightshift3d-paint-options">
          {VEHICLE_PAINTS.map(paint=><button key={paint.id} type="button" className={vehicleStyle.paint===paint.id?"is-active":""} aria-label={`Paint ${paint.label}`} aria-pressed={vehicleStyle.paint===paint.id} onClick={()=>updateVehicleStyle("paint",paint.id)}>
            <span aria-hidden="true" style={{backgroundColor:`rgb(${paint.color.map(channel=>Math.round(channel*255)).join(",")})`}}/>
            <small>{paint.label}</small>
          </button>)}
        </div>
      </div>
      <label><span>Wheel finish</span><select aria-label="Wheel finish" value={vehicleStyle.wheelFinish} onChange={event=>updateVehicleStyle("wheelFinish",event.target.value as WheelFinishId)}>
        {WHEEL_FINISHES.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
      <label><span>Rear spoiler</span><select aria-label="Rear spoiler" value={vehicleStyle.spoiler} onChange={event=>updateVehicleStyle("spoiler",event.target.value as SpoilerId)}>
        {SPOILER_OPTIONS.map(item=><option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>
      <label><span>Engine tune</span><select aria-label="Engine tune" value={vehicleStyle.engineLevel} onChange={event=>updateVehicleStyle("engineLevel",Number(event.target.value))}>{[0,1,2,3].map(level=><option key={level} value={level}>Stage {level} · {level===0?"Stock":`+${level*5.5}% power`}</option>)}</select></label>
      <label><span>Tyre grip</span><select aria-label="Tyre grip" value={vehicleStyle.gripLevel} onChange={event=>updateVehicleStyle("gripLevel",Number(event.target.value))}>{[0,1,2,3].map(level=><option key={level} value={level}>Stage {level} · {level===0?"Stock":`+${level*12}% grip`}</option>)}</select></label>
      <label><span>Nitro capacity</span><select aria-label="Nitro capacity" value={vehicleStyle.nitroLevel} onChange={event=>updateVehicleStyle("nitroLevel",Number(event.target.value))}>{[0,1,2,3].map(level=><option key={level} value={level}>Stage {level} · {100+level*15}% capacity</option>)}</select></label>
      <button type="button" className="nightshift3d-apply-upgrades" onClick={restart}>Apply upgrades & restart</button>
      <p>Original GameWave vehicle setup · paint, wheels, aero and performance tune save on this device. Upgrades are local setup options, not paid items.</p>
    </div>}
    {showSettings&&<div className="nightshift3d-settings">
      <div className="nightshift3d-quality-status"><span>Graphics profile</span><b>{graphicsQuality.profile.label}</b><small>{graphicsQuality.profile.reason}</small></div>
      <label>Steering sensitivity <b>{sensitivity.toFixed(2)}×</b><input type="range" min=".5" max="1.8" step=".05" value={sensitivity} onChange={event=>setSensitivity(Number(event.target.value))}/></label>
      <p>Only implemented settings are shown. Best lap and preferences are stored locally on this device. The original 2D game and its legacy records remain available.</p>
    </div>}
    <div className="nightshift3d-controls">
      <div className="nightshift3d-touch-steer">
        <button type="button" onPointerDown={event=>{event.preventDefault();setHeld("left",true);}} onPointerUp={()=>setHeld("left",false)} onPointerLeave={()=>setHeld("left",false)} onPointerCancel={()=>setHeld("left",false)} aria-label="Steer left">◀</button>
        <button type="button" onPointerDown={event=>{event.preventDefault();setHeld("right",true);}} onPointerUp={()=>setHeld("right",false)} onPointerLeave={()=>setHeld("right",false)} onPointerCancel={()=>setHeld("right",false)} aria-label="Steer right">▶</button>
      </div>
      <div className="nightshift3d-touch-pedals">
        <button type="button" onPointerDown={event=>{event.preventDefault();setHeld("brake",true);}} onPointerUp={()=>setHeld("brake",false)} onPointerLeave={()=>setHeld("brake",false)} onPointerCancel={()=>setHeld("brake",false)}>Brake</button>
        <button type="button" onPointerDown={event=>{event.preventDefault();setHeld("throttle",true);}} onPointerUp={()=>setHeld("throttle",false)} onPointerLeave={()=>setHeld("throttle",false)} onPointerCancel={()=>setHeld("throttle",false)}>Accelerate</button>
        <button type="button" onPointerDown={event=>{event.preventDefault();setHeld("nitro",true);}} onPointerUp={()=>setHeld("nitro",false)} onPointerLeave={()=>setHeld("nitro",false)} onPointerCancel={()=>setHeld("nitro",false)}>Nitro</button>
      </div>
    </div>
    <p className="nightshift3d-help">Keyboard: WASD / Arrow keys · Space: Nitro · P or Esc: Pause · R: Restart · Drift: steer while moving · Gamepad: Left stick, RT accelerate, LT brake, A nitro</p>
  </section>;
}
