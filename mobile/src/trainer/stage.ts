import {athleteGlb} from './athleteData.ts';
import {pickableRegions,regionFamilies,explorerGroups} from './regions.ts';
import {renderer} from './skin.ts';
import {press as pressRig} from './press.ts';
import {motions} from './motions.ts';
/** Offline WebGL stage. Meshes, materials, rig and movement paths are original. */
export const stage = "const encodedAthlete="+JSON.stringify(athleteGlb)+";const groups="+JSON.stringify(pickableRegions)+";const regionFamilies="+JSON.stringify(regionFamilies)+";const explorerGroups="+JSON.stringify(explorerGroups)+";"+String.raw`
const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl',{alpha:!!cfg.explorer,antialias:true});
if(!gl) throw Error('This device could not initialize WebGL.');
const pi=Math.PI, sin=Math.sin,cos=Math.cos, clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
const add=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(v,k)=>v.map(x=>x*k);
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0), len=a=>Math.sqrt(dot(a,a)), unit=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,t)=>add(mul(a,1-t),mul(b,t));
const axes=(x,y,z,p)=>[...x,0,...y,0,...z,0,...p,1];
const translate=p=>axes([1,0,0],[0,1,0],[0,0,1],p);
const scale=(x,y,z)=>axes([x,0,0],[0,y,0],[0,0,z],[0,0,0]);
const rx=a=>axes([1,0,0],[0,cos(a),sin(a)],[0,-sin(a),cos(a)],[0,0,0]);
function mm(a,b){const m=[];for(let j=0;j<4;j++)for(let i=0;i<4;i++)m.push(a[i]*b[j*4]+a[4+i]*b[j*4+1]+a[8+i]*b[j*4+2]+a[12+i]*b[j*4+3]);return m}
function pt(m,v){return [0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]+m[12+i])}
function bone(a,b){const y=unit(sub(b,a)),ref=Math.abs(y[2])>.94?[1,0,0]:[0,0,1],x=unit(cross(y,ref));return axes(x,y,cross(x,y),a)}
function joint(a,b,pole,l1,l2){let r=sub(b,a),d=clamp(len(r),.001,l1+l2-.00001),n=unit(r),h=(l1*l1-l2*l2+d*d)/(2*d);let v=sub(pole,mul(n,dot(pole,n)));return add(a,add(mul(n,h),mul(unit(v),Math.sqrt(Math.max(0,l1*l1-h*h)))))}
const vertex='attribute vec3 pos,norm;uniform mat4 model,vp;varying mediump vec3 n,world,local;void main(){local=pos;world=(model*vec4(pos,1.)).xyz;vec3 x=model[0].xyz,y=model[1].xyz,z=model[2].xyz;n=normalize(x*norm.x/dot(x,x)+y*norm.y/dot(y,y)+z*norm.z/dot(z,z));gl_Position=vp*model*vec4(pos,1.);}';
const fragment=[
 'precision mediump float;uniform vec3 color;uniform float floorFade;uniform bool picking,onFloor,gripping;uniform vec3 viewEye;uniform vec3 shadows[3];varying mediump vec3 n,world,local;',
 'float occlusion(vec3 joint,float width){vec2 d=world.xz-joint.xz;float r=width+.18*joint.y;return exp(-dot(d,d)/(r*r))*.70/(1.+4.*max(0.,joint.y));}',
 'void main(){if(picking){gl_FragColor=vec4(color,1.);return;}vec3 N=normalize(n);',
 'if(gripping){vec3 V=normalize(viewEye-world);float contact=smoothstep(.015,.033,length(local.yz-vec2(.068,0.)));',
 'float tone=.48+.52*max(0.,dot(N,normalize(V+vec3(-.45,.95,.1))))+.12*max(N.y,0.);',
 'vec3 p=local*1000.;float valley=abs(mod(p.x+40.,19.8)-9.9);',
 'float digit=smoothstep(46.,76.,p.y)*(1.-smoothstep(37.,43.,abs(p.x)));',
 'tone*=1.-digit*.22*smoothstep(7.,9.8,valley);',
 'float fold=min(abs(p.y-74.),abs(p.y-89.));tone*=1.-digit*.13*(1.-smoothstep(.0,1.25,fold));',
 'float nail=length(vec2((p.x+14.)/7.,(p.y-58.)/5.6));',
 'tone+=smoothstep(43.,45.,p.z)*(.095*(1.-smoothstep(.85,1.,nail))-.08*(1.-smoothstep(.0,.19,abs(nail-1.))));',
 'gl_FragColor=vec4(color*tone*(.61+.39*contact)+vec3(.095*pow(1.-min(1.,abs(dot(V,N))),3.)),1.);return;}',
 'if(onFloor){float r=length(world.xz);float rim=1.-smoothstep(.003,.012,abs(r-1.12));',
 'vec2 grid=abs(fract(world.xz/.40+.5)-.5);float line=1.-smoothstep(.001,.007,min(grid.x,grid.y));',
 'float shade=max(occlusion(shadows[0],.12),max(occlusion(shadows[1],.12),occlusion(shadows[2],.35)));',
 'vec3 ground=mix(vec3(.043,.051,.071),vec3(.17,.185,.222),exp(-r*r*1.95));',
 'float fade=1.-smoothstep(.48,2.3,r);gl_FragColor=vec4(mix(vec3(.043,.051,.071),ground*(1.-shade*.94),smoothstep(.0,floorFade,gl_FragCoord.y))*fade,fade);return;}',
 'float light=.41+.60*max(dot(N,normalize(vec3(-.55,.82,.7))),0.)+.33*max(dot(N,normalize(vec3(.7,.35,-.7))),0.);gl_FragColor=vec4(color*light,1.);}'
].join('\n');
const prog=gl.createProgram();
for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));gl.attachShader(prog,s);gl.deleteShader(s)}
gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Shader link failed');gl.useProgram(prog);
const loc=name=>gl.getUniformLocation(prog,name),uModel=loc('model'),uVP=loc('vp'),uColor=loc('color'),uPicking=loc('picking'),uFloor=loc('onFloor'),uGrip=loc('gripping'),uEye=loc('viewEye'),uFade=loc('floorFade'),uShadows=loc('shadows[0]');
const pos=gl.getAttribLocation(prog,'pos'),norm=gl.getAttribLocation(prog,'norm');gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
function mesh(vertices){const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);return {buf,count:vertices.length/6}}
function loft(profile,sides=20){let data=[];function v(i,j){const [y,r]=profile[i],b=profile[Math.max(0,i-1)],a=profile[Math.min(profile.length-1,i+1)],angle=j/sides*2*pi,n=unit([cos(angle)*(a[0]-b[0]),b[1]-a[1],sin(angle)*(a[0]-b[0])]);return [r*cos(angle),y,r*sin(angle),...n]}
for(let i=0;i<profile.length-1;i++)for(let j=0;j<sides;j++){data.push(...v(i,j),...v(i+1,j),...v(i+1,j+1),...v(i,j),...v(i+1,j+1),...v(i,j+1))}return mesh(data)}
const ball=loft(Array.from({length:15},(_,i)=>[-cos(pi*i/14),sin(pi*i/14)])), tube=loft([[-1,.001],[-1,1],[1,1],[1,.001]]);
const cube=(()=>{let d=[];for(let i=0;i<3;i++)for(const sign of [-1,1]){for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){let p=[0,0,0],n=[0,0,0];p[i]=n[i]=sign;p[(i+1)%3]=a;p[(i+2)%3]=b;d.push(...p,...n)}}return mesh(d)})();

const skin=[.73,.52,.39],jersey=[.26,.31,.32],shorts=[.14,.18,.20],shoe=[.76,.79,.73],lime=[.76,1,.20],cyan=[.17,.80,.86],steel=[.36,.42,.43],rubber=[.21,.235,.245],hair=[.10,.085,.075],floor=[.020,.023,.026];
let items=[],base=translate([0,0,0]),exploring=cfg.explorer,anatomy=true,selected='',id=cfg.id,primary=cfg.primary,secondary=cfg.secondary,primaryRegions=cfg.primaryRegions,secondaryRegions=cfg.secondaryRegions;
function put(g,m,c,group){items.push([g,mm(base,m),anatomy&&group?(group===selected||group===primary?lime:group===secondary?cyan:[.48,.56,.53]):c,group])}
function shape(g,p,s,c,group){put(g,mm(translate(p),scale(...s)),c,group)}
const oval=(p,s,c,g)=>shape(ball,p,s,c,g),box=(p,s,c)=>shape(cube,p,s,c);
function rod(a,b,r,c){put(tube,mm(bone(mix(a,b,.5),b),scale(r,len(sub(a,b))/2,r)),c)}

const grips=[];function dumbbell(p,axis){const n=unit(axis);grips.push({p,n});rod(add(p,mul(n,-.097)),add(p,mul(n,.097)),.016,steel);for(const s of [-1,1]){rod(add(p,mul(n,s*.067)),add(p,mul(n,s*.119)),.070,rubber);rod(add(p,mul(n,s*.12)),add(p,mul(n,s*.123)),.054,[.09,.10,.12]);rod(add(p,mul(n,s*.124)),add(p,mul(n,s*.126)),.017,steel)}}
function barbell(c,w){grips.push({p:c,n:[1,0,0],span:w-.11});rod(add(c,[-w,0,0]),add(c,[w,0,0]),.014,steel);for(const s of [-1,1]){rod(add(c,[s*(w-.10),0,0]),add(c,[s*(w-.046),0,0]),.139,rubber);rod(add(c,[s*(w-.045),0,0]),add(c,[s*(w-.038),0,0]),.049,lime)}}
function rack(height,z,width){for(const s of [-1,1]){box([s*width,height/2,z],[.026,height/2,.029],steel);box([s*width,.035,z],[.058,.035,.33],rubber)}rod([-width,height,z],[width,height,z],.022,steel)}
`+renderer+pressRig+motions+String.raw`
// Contoured trainers with one continuous upper, inset midsole and outsole.
function shoeShell(profile){
 const data=[], count=48;
 function vertex(i,j){
  // A continuous perimeter around each horizontal section keeps the toe round.
  const [y,w,heel,toe]=profile[i],a=j*2*pi/count;
  const x=cos(a),z=sin(a),curve=t=>Math.sign(t)*Math.pow(Math.abs(t),.8);
  return [w*curve(x)*(1+.095*z),y,(toe+heel)*.5+(toe-heel)*.5*curve(z)];
 }
 function sample(i,j){
  const p=vertex(i,j);
  const around=sub(vertex(i,j+1),vertex(i,j-1));
  const vertical=sub(vertex(Math.min(i+1,profile.length-1),j),vertex(Math.max(i-1,0),j));
  return [...p,...unit(cross(vertical,around))];
 }
 const rows=profile.map((_,i)=>Array.from({length:count+1},(_,j)=>sample(i,j)));
 for(let i=0;i<rows.length-1;i++)for(let j=0;j<count;j++){
  const a=rows[i],b=rows[i+1];
  data.push(...a[j],...b[j],...a[j+1],...a[j+1],...b[j],...b[j+1]);
 }
 return mesh(data)
}
const upperShoe=shoeShell([
 [-.069,.052,-.067,.20],[-.059,.057,-.071,.211],[-.045,.057,-.070,.210],
 [-.033,.056,-.07,.206],[-.024,.055,-.069,.193],[-.017,.054,-.068,.171],
 [-.011,.053,-.068,.148],[.002,.052,-.066,.116],[.022,.05,-.064,.078],
 [.034,.048,-.06,.052],[.039,.047,-.057,.045],[.042,.046,-.055,.044],
 [.044,.041,-.05,.04],[.039,.036,-.045,.034],[.036,.001,-.006,-.004]]);
const soleShoe=shoeShell([[-.078,.001,.04,.042],[-.078,.052,-.065,.201],
 [-.076,.057,-.071,.209],[-.071,.059,-.073,.213],[-.058,.059,-.073,.214],
 [-.056,.058,-.072,.213],[-.055,.056,-.07,.208]]);
function finishBody(pose){
 applyPose(pose);
 if(id==='dumbbell-chest-press')attachPressWeights();
 base=skinMatrices[4];
 for(const side of [-1,1]){
   oval([side*.03,.6576,.084],[.013,.0043,.0119],[.475,.49,.505]);
   oval([side*.0305,.658,.0955],[.0048,.00312,.00098],[.18,.19,.215]);
   oval([side*.0305-.0014,.659,.09638],[.00074,.00068,.00021],[.68,.7,.72]);
 }
 for(const l of pose.limbs){
   base=id==='map'?mm(l.foot,scale(.972,1,.943)):l.foot;
   put(upperShoe,translate([0,0,0]),[.49,.50,.525]);
   put(soleShoe,translate([0,-.002,0]),[.345,.35,.365]);
   for(let i=0;i<4;i++)rod([-.019,.038-i*.009,.043+i*.016],[.019,.038-i*.009,.043+i*.016],.0018,[.41,.42,.44]);
 }
 base=translate([0,0,0]);box([0,-.044,0],[11,.04,11],floor);
}
function build(t,cycle=phase){grips.length=0;items=[];base=translate([0,0,0]);
const extra=extraPose(id,t,cycle);
if(extra){extraEquipment(id,t,extra);finishBody(extra);return}
const squat=id==='squat'||id==='barbell-squat',hinge=id==='kettlebell-deadlift',press=id.includes('chest-press')||id==='barbell-bench-press',bridge=id==='glute-bridge',leg=id==='leg-press',hang=id==='dead-hang',calf=id==='calf-raise';
const bend=squat?t:0,forward=hinge?1.15*t:.25*bend;
const heel=calf?.70*t:0,heelRise=calf?plantedAnkle(heel)-.080:0;
let pelvis=[0,.90-.37*bend-(hinge?.28*t:0)+heelRise,-.22*bend-(hinge?.24*t:0)];
let tilt=forward;if(press){pelvis=[0,.54,.06];tilt=-pi/2}if(bridge){pelvis=[0,.13+.20*t,.12];tilt=-pi/2-.44*t}if(leg){pelvis=[0,.49,0];tilt=-.63}if(hang)pelvis[1]+=.13;
const root=mm(translate(pelvis),rx(tilt));
const isGripPress=id==='dumbbell-chest-press';
const head=isGripPress?mm(translate([0,-.020,0]),root):bridge?mm(mm(root,translate([0,.488,0])),mm(rx(.44*t),translate([0,-.488,0]))):root;
const limbs=[],hands=[];
for(let s of [-1,1]){
 const hip=pt(root,[s*.094,0,0]),ankle=press?[s*.245,.084,.35]:bridge?[s*.15,.079,.66]:leg?[s*.161,.82+.17*t,.48+.10*t]:[s*(squat?.163:id==='map'?.134:.11),.080+heelRise+(hang?.13:0),hang?-.06:0];
 const knee=id==='map'?[s*.118,.488,.026]:joint(hip,ankle,[s*.10,0,1],.416,.417);
 const turn=id==='map'?s*.23:0;
 const foot=mm(translate(ankle),mm(axes([cos(turn),0,-sin(turn)],[0,1,0],[sin(turn),0,cos(turn)],[0,0,0]),rx(leg?-2.24:heel)));
 const shoulder=pt(root,[s*(id==='map'?.189:.196),id==='map'?.416:.424,0]);let elbow,hand;
 if(isGripPress){({hand,elbow}=pressArm(shoulder,s,t))}
 else if(press){hand=pt(root,[s*(id==='barbell-bench-press'?.276:.265-.065*t),.358,.22+.33*t]);elbow=joint(shoulder,hand,[s,0,.03],.293,.272)}
 else if(hang){hand=[s*.244,2.005,.035];elbow=joint(shoulder,hand,[s*.12,0,-1],.29,.28)}
 else if(id==='barbell-squat'){hand=pt(root,[s*.323,.454,-.099]);elbow=joint(shoulder,hand,[s*.15,-1,-.12],.29,.265)}
 else if(squat){hand=pt(root,[s*.108,.16+.17*t,.265+.12*t]);elbow=joint(shoulder,hand,[s*.28,-1,-.2],.29,.265)}
 else if(id==='lateral-raise'||id==='front-raise'){const a=.13+1.36*t,side=id==='lateral-raise';let dir=[s*(side?sin(a):.10),-cos(a),side?.13:sin(a)];elbow=add(shoulder,mul(unit(dir),.29));hand=add(elbow,mul(unit(add(dir,[0,.04,.17])),.27))}
 else if(id.includes('curl')){elbow=add(shoulder,[s*.033,-.282,.026]);const a=.15+2.05*t;hand=add(elbow,[s*.016,-.267*cos(a),.267*sin(a)])}
 else if(hinge){hand=[s*.069,shoulder[1]-.545,.125];elbow=joint(shoulder,hand,[s*.15,0,-1],.29,.27)}
 else if(bridge){elbow=add(shoulder,[s*.071,-.018,.27]);hand=add(elbow,[s*.035,.014,.26])}
 else if(leg){hand=add(pelvis,[s*.236,.08,.11]);elbow=joint(shoulder,hand,[s*.12,-1,-.35],.29,.27)}
 else {elbow=add(shoulder,[s*.036,-.281,.01]);hand=add(elbow,[s*.019,-.258,.049])}
 if(id==='map'){elbow=add(shoulder,[s*.092,-.25,.003]);hand=add(elbow,[s*.081,-.24,.052])}
 hands.push(hand);
 const inward=-s*.29;
 limbs.push({hip,knee,ankle,shoulder,elbow,hand,foot,palm:isGripPress?pressChildren[s>0?1:0].palm:undefined,...(id==='map'?{
   fingerCurl:.13,palm:axes([cos(inward),0,sin(inward)],[0,1,0],[-sin(inward),0,cos(inward)],[0,0,0])
 }:{})});
 if(['dumbbell-curl','hammer-curl','lateral-raise','front-raise'].includes(id))dumbbell(hand,id==='hammer-curl'?[0,0,1]:[1,0,0]);
 if(id==='band-curl'){rod([s*.11,.035,.055],hand,.009,lime)}
}
if(press){box([0,.375,.104],[.157,.045,.21],rubber);box([0,.375,-.467],[.158,.045,.350],rubber);
 rod([-.17,.32,-.114],[.17,.32,-.114],.022,steel);rod([0,.15,-.43],[0,.31,-.56],.019,steel);
 if(id==='barbell-bench-press'){for(const s of [-1,1]){box([s*.43,.39,-.70],[.024,.39,.024],steel);box([s*.43,.778,-.662],[.028,.020,.065],rubber);box([s*.43,.027,-.70],[.065,.027,.19],steel)}}
 for(const z of [-.62,.22]){box([0,.182,z],[.025,.182,.035],steel);box([0,.023,z],[.189,.023,.045],steel)}}
if(id==='barbell-bench-press'||id==='barbell-squat')barbell(mix(hands[0],hands[1],.5),.79);
if(id==='barbell-squat'){
 rack(1.71,-.45,.57);
 for(const s of [-1,1]){
  box([s*.57,.73,-.24],[.027,.025,.24],steel);
  box([s*.57,1.29,-.388],[.031,.028,.09],rubber);
  box([s*.57,1.319,-.319],[.031,.046,.014],steel);
 }
}
if(hang)rack(2.01,.035,.55);
if(hinge){const h=mix(hands[0],hands[1],.5);rod(hands[0],hands[1],.014,steel);for(const s of [-1,1])rod(add(h,[s*.073,0,0]),add(h,[s*.063,-.10,0]),.014,steel);oval(add(h,[0,-.153,0]),[.10,.092,.089],rubber)}
if(id==='cable-curl'){
 const center=mix(hands[0],hands[1],.5),pulley=[0,.12,.65];
 box([0,.035,.88],[.26,.035,.26],rubber);
 for(const s of [-1,1]){box([s*.17,.64,.91],[.022,.61,.025],steel);rod([s*.080,.087,.89],[s*.080,1.22,.89],.008,steel)}
 box([0,1.25,.90],[.196,.029,.045],steel);
 for(let j=0;j<8;j++)box([0,.086+j*.027+(j>=5?.16*t:0),.89],[.129,.011,.064],rubber);
 rod([-.03,1.18,.89],[.03,1.18,.89],.037,rubber);
 rod([-.022,.12,.65],[.022,.12,.65],.046,rubber);
 rod([0,.224+.16*t,.89],[0,1.18,.918],.005,steel);
 rod([0,1.18,.851],pulley,.005,steel);
 rod(hands[0],hands[1],.016,steel);rod(center,pulley,.006,steel)
}
if(bridge)box([0,.014,0],[.39,.014,.94],[.17,.25,.24]);
if(leg){for(const s of [-1,1]){
 box([s*.338,.035,.43],[.037,.035,.64],steel);rod([s*.338,.062,.85],[s*.338,1.10,.86],.029,steel)}
 box([0,.044,.89],[.371,.037,.049],steel);box([0,.20,-.02],[.052,.17,.060],steel);
 box([0,.351,.015],[.236,.056,.224],rubber);put(cube,mm(mm(translate([0,.60,-.19]),rx(-.63)),scale(.22,.28,.045)),rubber);const y=.82+.17*t,z=.625+.10*t;put(cube,mm(mm(translate([0,y,z]),rx(-.67)),scale(.31,.19,.035)),steel);for(const s of [-1,1])rod([s*.34,.13,-.15],[s*.34,1.28,1.05],.028,steel)}
finishBody({root,head,limbs,spineBend:hang?.018*t:0});
}
`;
