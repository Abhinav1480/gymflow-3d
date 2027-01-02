export const controls=String.raw`
const message=(type,value)=>window.ReactNativeWebView&&window.ReactNativeWebView.postMessage(JSON.stringify({type,value}));
let baseDistance=4.05,yaw=.54,pitch=.09,zoom=1,target=[0,.88,0],playing=!cfg.explorer,loop=true,speed=1,phase=0,previous=0,lastTick=0,frame=0,dead=false,dirty=true,panMode=false,focusedGroup=null;
let suspended=false,highlightStart=0,reducedMotion=false,spin=0,lastMove=0;function reset(){spin=0;
 focusedGroup=null;
 const suggested=extraPose(id,0,0)?.camera;
 yaw=exploring?-.42:suggested?.yaw??(id.includes('press')?.9:.48);pitch=suggested?.pitch??.10;zoom=1;
 baseDistance=suggested?.distance??(id==='dead-hang'?4.68:3.85);
 target=suggested?.target?.slice()??[0,id==='glute-bridge'?.30:id.includes('press')?.60:id==='dead-hang'?1.01:.87,0];
 if(exploring){pitch=.018;target=[0,.798,0];baseDistance=3.47}
 dirty=true;
}
reset();
const landmarks={
 'Upper chest':[2,[.08,.392,.095]],'Front deltoids':[13,[.211,.414,.045]],'Side deltoids':[13,[.239,.420,.005]],'Rear deltoids':[13,[.208,.418,-.048]],
 'Trapezius':[2,[.053,.417,-.075]],'Latissimus dorsi':[2,[.125,.286,-.065]],'Abdominals':[1,[.030,.205,.097]],'Obliques':[1,[.109,.183,.068]],
 'Chest':[2,[.068,.35,.11]],'Upper back':[2,[.065,.36,-.09]],'Lower back':[1,[.045,.160,-.10]],
 'Core':[1,[.018,.184,.095]],'Glutes':[0,[.073,-.032,-.11]],'Shoulders':[13,[.198,.421,.03]],
 'Biceps':[13,[.258,.29,.05]],'Triceps':[13,[.258,.29,-.035]],'Forearms':[14,[.392,.05,.04]],
 'Quadriceps':[16,[.105,-.23,.07]],'Hamstrings':[16,[.115,-.20,-.06]],'Calves':[17,[.11,-.56,-.05]]
};
let transition=null;
function pivot(){return focusedGroup&&skinMatrices.length?pt(skinMatrices[landmarks[focusedGroup][0]],landmarks[focusedGroup][1]):target.slice()}
function beginMove(){if(!exploring||reducedMotion)return;transition={yaw,pitch,zoom,center:pivot(),time:performance.now()}}
function draw(pick=false){const ratio=Math.min(window.devicePixelRatio||1,(playing||transition||pointers.size||Math.abs(spin)>.0006)?quality:Math.min(3,Math.sqrt(3600000/Math.max(1,canvas.clientWidth*canvas.clientHeight)))),w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
if(!pick&&exploring&&typeof updatePreview==='function')updatePreview(w,h);
gl.viewport(0,0,w,h);const aspect=w/h,f=1/Math.tan(.51/2),projection=[f/aspect,0,0,0,0,f,0,0,0,0,-1.01,-1,0,0,-.1005,0];
let center=pivot(),az=yaw,el=pitch,magnify=zoom;
if(transition){
 const t=clamp((performance.now()-transition.time)/600,0,1),k=t*t*(3-2*t);
 az=transition.yaw+k*Math.atan2(sin(yaw-transition.yaw),cos(yaw-transition.yaw));
 el=transition.pitch+k*(pitch-transition.pitch);
 magnify=transition.zoom+k*(zoom-transition.zoom);
 center=mix(transition.center,center,k);
 if(t>=1)transition=null;
}
const distance=baseDistance*Math.max(1,(exploring?.50:.68)/aspect)/magnify;
const back=[sin(az)*cos(el),sin(el),cos(az)*cos(el)],right=unit(cross([0,1,0],back)),up=cross(back,right),eye=add(center,mul(back,distance));
const view=[right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,-dot(right,eye),-dot(up,eye),-dot(back,eye),1];
const camera=mm(projection,view);gl.useProgram(prog);gl.uniform3fv(uEye,eye);gl.uniform1f(uFade,h*.035);gl.uniformMatrix4fv(uVP,false,camera);if(rigPose)gl.uniform3fv(uShadows,new Float32Array([...rigPose.limbs[0].ankle,...rigPose.limbs[1].ankle,...rigPose.root.slice(12,15)]));gl.uniform1i(uPicking,pick?1:0);gl.clearColor(...(pick||cfg.explorer?[0,0,0]:[.043,.051,.071]),cfg.explorer&&!pick?0:1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);
let last=null;for(const [g,m,c,group] of items){if(g!==last){gl.bindBuffer(gl.ARRAY_BUFFER,g.buf);gl.vertexAttribPointer(pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(norm,3,gl.FLOAT,false,24,12);last=g}
gl.uniform1i(uGrip,g===closedGrip?1:0);gl.uniform1i(uFloor,c===floor?1:0);gl.uniformMatrix4fv(uModel,false,m);gl.uniform3fv(uColor,pick?[(groups.indexOf(group)+1)/255,0,0]:c);if(g.index){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.index);gl.drawElements(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0)}else gl.drawArrays(gl.TRIANGLES,0,g.count)}drawSkin(camera,eye,pick,az)}
let quality=1.85,slow=0;
function wake(){dirty=true;if(!suspended&&!dead&&!frame&&!document.hidden)frame=requestAnimationFrame(tick)}
function tick(now){frame=0;if(dead||suspended)return;if(transition)dirty=true;if(glow<1){glow=clamp((now-highlightStart)/600,0,1);dirty=true}if(!pointers.size&&Math.abs(spin)>.0006){yaw+=spin;spin*=.89;dirty=true}if(previous&&playing){let delta=Math.min(90,now-previous);phase+=delta*speed/4400;if(phase>=1){if(loop)phase%=1;else{phase=1;playing=false;message('playing',false)}}dirty=true}if(previous&&playing&&now-previous>42){if(++slow>30)quality=1}else slow=0;previous=now;
if(dirty){const ramp=1-Math.abs(2*phase-1);build(ramp*ramp*(3-2*ramp),phase);const wasMoving=!!transition;draw();dirty=wasMoving&&!transition;if(now-lastTick>170){message('phase',phase);lastTick=now}}if(!frame&&(dirty||playing||transition||glow<1||Math.abs(spin)>.0006)&&!document.hidden)frame=requestAnimationFrame(tick)}
window.command=function(action,value){
if(action==='suspend'){
 suspended=!!value; previous=0;
 if(suspended){cancelAnimationFrame(frame);frame=0}else wake();
 return
}
// Center on the selected pair at the current viewing angle, preserving left/right symmetry.
if(action==='inspect'&&exploring&&explorerGroups[value]){
 const name=explorerGroups[value][0],anchor=landmarks[name];
 const y=anchor&&skinMatrices.length?pt(skinMatrices[anchor[0]],anchor[1])[1]:name==='Neck'?1.44:.73;
 beginMove();spin=0;focusedGroup=null;
 target=[0,clamp(y,.38,1.29),0];zoom=name==='Forearms'?1.25:1.52;
}
if(action==='reduced'){reducedMotion=!!value;if(reducedMotion){spin=0;transition=null;glow=1}}
if(action==='scene'){transition=null;id=value.id;primary=value.primary;secondary=value.secondary;primaryRegions=value.primaryRegions;secondaryRegions=value.secondaryRegions;selected='';phase=0;playing=!value.explorer;exploring=value.explorer;anatomy=true;previous=0;reset()}
if(action==='focus'&&landmarks[value]){beginMove();spin=0;focusedGroup=value;zoom=1.68;
 const rear=['Upper back','Lower back','Glutes','Hamstrings','Triceps','Calves','Rear deltoids','Trapezius','Latissimus dorsi'].includes(value);
 const oblique=value==='Side deltoids'||value==='Obliques',lateral=oblique?1.6:value==='Latissimus dorsi'?.82:.35;
 const direction=unit(rigPose?rotateVector(rigPose.root,[lateral,.18,rear?-1:1]):[lateral,.18,rear?-1:1]);
 yaw=Math.atan2(direction[0],direction[2]);pitch=clamp(Math.asin(direction[1]),-1.22,1.22);}
if(action==='zoom')zoom=clamp(zoom*value,.6,3.4);
if(action==='panMode')panMode=!!value;
if(action==='play') {if(phase>=1)phase=0;playing=value}
if(action==='replay'){phase=0;playing=true}if(action==='loop')loop=value;if(action==='speed')speed=value;
if(action==='seek'){phase=value;playing=false}if(action==='overlay')anatomy=value;
if(action==='camera'){if(exploring&&cfg.explorer&&rigPose)beginMove();reset();if(value!=='reset')yaw=value==='rear'?pi:value==='side'?pi/2:exploring?-.42:0}
if(action==='select'){highlightStart=performance.now();glow=reducedMotion||!exploring?1:0;selected=value;anatomy=true}wake()};
let pointers=new Map(),gesture=null,start=null,moved=false;
function touchData(){let p=Array.from(pointers.values());return p.length<2?{x:p[0][0],y:p[0][1],distance:0}:{x:(p[0][0]+p[1][0])/2,y:(p[0][1]+p[1][1])/2,distance:Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])}}
canvas.onpointerdown=e=>{if(transition){const k=clamp((performance.now()-transition.time)/600,0,1),f=k*k*(3-2*k);target=mix(transition.center,pivot(),f);focusedGroup=null;yaw=transition.yaw+f*Math.atan2(sin(yaw-transition.yaw),cos(yaw-transition.yaw));pitch=transition.pitch+f*(pitch-transition.pitch);zoom=transition.zoom+f*(zoom-transition.zoom);transition=null}spin=0;canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);gesture=touchData();if(pointers.size===1){start=gesture;moved=false}else moved=true};
canvas.onpointermove=e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);let g=touchData(),dx=g.x-gesture.x,dy=g.y-gesture.y;if(Math.hypot(g.x-start.x,g.y-start.y)>5)moved=true;
if(focusedGroup&&(panMode||pointers.size>1)){target=pt(skinMatrices[landmarks[focusedGroup][0]],landmarks[focusedGroup][1]);focusedGroup=null}
if(pointers.size===1&&!panMode){if(cfg.explorer&&!moved)return;lastMove=performance.now();spin=reducedMotion?0:clamp(-dx*.006,-.09,.09);yaw-=dx*.009;if(!cfg.explorer)pitch=clamp(pitch+dy*.007,-1,1.25)}else{if(gesture.distance>1)zoom=clamp(zoom*g.distance/gesture.distance,cfg.explorer?1:.6,3.4);target[0]-=dx*.003*cos(yaw)/zoom;target[2]+=dx*.003*sin(yaw)/zoom;target[1]+=dy*.003/zoom}if(exploring){target[0]=clamp(target[0],-.33,.33);target[1]=clamp(target[1],.17,1.51);target[2]=clamp(target[2],-.27,.27)}gesture=g;wake()};
function pick(e){draw(true);let rect=canvas.getBoundingClientRect(),pixel=new Uint8Array(4);gl.readPixels(clamp(Math.floor((e.clientX-rect.left)*canvas.width/rect.width),0,canvas.width-1),clamp(Math.floor((rect.bottom-e.clientY)*canvas.height/rect.height),0,canvas.height-1),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);let group=groups[pixel[0]-1];if(group){
 if(cfg.explorer)group=Object.keys(explorerGroups).find(name=>explorerGroups[name].includes(group));
 if(group){window.command('select',group);if(cfg.explorer)window.command('inspect',group);message('muscle',group)}
}wake()}
canvas.onpointerup=e=>{wake();if(performance.now()-lastMove>95||!moved)spin=0;if(pointers.size===1&&pointers.has(e.pointerId)&&!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<=5)pick(e);pointers.delete(e.pointerId);if(pointers.size)gesture=touchData()};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);moved=true;if(pointers.size)gesture=touchData()};
canvas.onwheel=e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.001),cfg.explorer?1:.6,3.4);wake()};
canvas.onwebglcontextlost=e=>{e.preventDefault();dead=true;cancelAnimationFrame(frame);message('error','Graphics interrupted. Reload the viewer to continue.')};
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0}else if(!dead){previous=0;wake()}});
window.onresize=wake;
window.addEventListener('pagehide',e=>{if(e.persisted)return;dead=true;cancelAnimationFrame(frame);
 for(const buf of [...attributes.map(a=>a.buffer),athleteIndices,pickIndices,ball.buf,cube.buf,tube.buf,wristWrap.buf,upperShoe.buf,soleShoe.buf])gl.deleteBuffer(buf);
 if(closedGrip){gl.deleteBuffer(closedGrip.index);gl.deleteBuffer(closedGrip.buf)}
 gl.deleteProgram(skinProgram);gl.deleteProgram(prog);
});wake();message('ready',true);
`;
