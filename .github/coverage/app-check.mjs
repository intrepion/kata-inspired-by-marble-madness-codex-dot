import a from 'node:assert/strict';
import fs from 'node:fs';
import {center,courses,width} from './engine.js';
const nodes=new Map(),frames=[],words=[],radii=[];let now=100;
const ctx=new Proxy({fillText:s=>words.push(s),arc:(x,y,r)=>radii.push(r),createRadialGradient:()=>({addColorStop(){}})},{get:(t,k)=>t[k]??(()=>{})});
class N extends EventTarget{
 dataset={};attrs={};style={};hidden=false;firstChild={textContent:''};width=960;height=600;
 getBoundingClientRect(){return {width:480,height:300}}
 setAttribute(k,v){this.attrs[k]=v}getContext(){return ctx}
 querySelector(k){return get(k)}setPointerCapture(i){this.capture=i}click(){this.dispatchEvent(new Event('click'))}
}
class PointerEvent extends Event{constructor(type,opts={}){super(type,{cancelable:true});Object.assign(this,opts);}}
const get=k=>{if(!nodes.has(k))nodes.set(k,new N);return nodes.get(k);};
const controls=['up','down','left','right','ignored'].map(k=>{const b=get(k);b.dataset.key=k;return b;});
const window=new EventTarget();
Object.assign(globalThis,{window,HTMLElement:N,PointerEvent,document:{querySelector:get,querySelectorAll:()=>controls},requestAnimationFrame:f=>frames.push(f)});
const {observe}=await import('./game.js');
const emit=(who,type,obj={})=>{const e=new PointerEvent(type,obj);who.dispatchEvent(e);return e;};
const tick=(n=1,dt=25)=>{while(n--){now+=dt;a.equal(frames.length,1);words.length=0;radii.length=0;frames.shift()(now);}};
const canvas=get('#game'),g=observe();
get('#pause').click();a.equal(g.state,'ready');tick();
get('#start').click();a.equal(get('#overlay').hidden,true);a.equal(g.state,'playing');
const startY=g.y;emit(window,'keydown',{key:'S'});tick(6);a.ok(g.y>startY);emit(window,'keyup',{key:'S'});
const checkpoint={time:g.time,y:g.y,score:g.score};
get('#start').click();a.deepEqual({time:g.time,y:g.y,score:g.score},checkpoint,'a stray start cannot restart an active run');
a.equal(emit(window,'keydown',{key:'F2'}).defaultPrevented,false);
emit(window,'keyup',{key:'F2'});
emit(window,'keydown',{key:'Escape'});a.equal(get('#pause').attrs['aria-label'],'Resume game');const frozen=g.time;tick(10);a.equal(g.time,frozen);a.equal(get('#status').textContent,'PAUSED');
emit(window,'blur');tick(2);a.equal(g.time,frozen,'blur does not resume a manually paused run');
emit(window,'keydown',{key:'Escape'});tick(2);a.ok(g.time<frozen);
const ptr=(type,x,y,id=7,other={})=>emit(canvas,type,{pointerId:id,clientX:x,clientY:y,isPrimary:true,button:0,...other});
a.equal(ptr('pointerdown',100,100,3,{button:2}).defaultPrevented,false);
a.equal(ptr('pointerdown',100,100,3,{isPrimary:false}).defaultPrevented,false);
ptr('pointerdown',100,100);a.equal(canvas.capture,7);
ptr('pointerup',100,100,8);
const initial=g.vx;ptr('pointermove',110,100,8);a.equal(g.vx,initial);
ptr('pointermove',120,115);a.ok(g.vx>initial);const speed=g.vx;ptr('pointercancel',120,115);ptr('pointermove',145,115);a.equal(g.vx,speed);
emit(get('left'),'pointerdown',{pointerId:42});a.equal(get('left').capture,42);emit(get('left'),'lostpointercapture');emit(window,'blur');a.equal(get('#status').textContent,'PAUSED');
get('#pause').click();const before=g.time;tick(1,1000);a.ok(Math.abs(before-g.time-.05)<1e-9);
Object.assign(g,{course:1,y:25,x:center(1,25),vx:0,vy:0,invuln:1});tick();a.match(get('#course').textContent,/02 \/ BEGINNER/);
Object.assign(g,{x:center(1,29),y:29});tick();a.ok(words.some(w=>w.includes('SPEED TO JUMP')));
Object.assign(g,{course:0,y:20.7,x:center(0,20.7),vx:0,vy:3,airborne:true});
tick();a.equal(g.airborne,true);a.equal(radii.at(-1),25,'airborne marble uses its raised drawing');
Object.assign(g,{y:22.1,x:center(0,22.1),vx:0,vy:0});tick();
a.equal(g.airborne,false);a.equal(radii.at(-1),19,'landing restores the rolling drawing');
Object.assign(g,{course:5,y:56,x:center(5,56),vx:0,vy:0});tick();a.equal(g.state,'won');a.equal(get('h2').textContent,'NICE ROLLING!');a.match(get('.eyebrow').textContent,/ALL SIX/);
get('#start').click();a.equal(g.course,0);a.equal(g.state,'playing');
Object.assign(g,{x:center(0,1)+width(0,1)+1,vx:0,vy:0,time:2});tick();tick();a.equal(g.state,'over');a.equal(get('h2').textContent,'TIME IS UP');a.equal(get('#overlay').hidden,false);
const realDocument=globalThis.document;
try {
 globalThis.document={...realDocument,querySelector:()=>null};
 await a.rejects(import('./game.js?missing-canvas'),/Missing game element: #game/);
 globalThis.document={...realDocument,querySelector:()=>({getContext:()=>null})};
 await a.rejects(import('./game.js?unavailable-context'),/2D canvas unavailable/);
} finally {
 globalThis.document=realDocument;
}
fs.writeFileSync('app.json',JSON.stringify(globalThis.__coverage__));
console.log('Marble Run actual keyboard, pointer, Canvas, pause, clock cap, stage HUD, win and timeout verified');
