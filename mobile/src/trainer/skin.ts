/** Original glTF skinning pipeline. Static body buffers and topology are uploaded once. */
export const renderer = String.raw`
const athleteBytes=Uint8Array.from(atob(encodedAthlete),c=>c.charCodeAt(0));
const container=new DataView(athleteBytes.buffer);
const jsonLength=container.getUint32(12,true);
const athlete=JSON.parse(new TextDecoder().decode(athleteBytes.subarray(20,20+jsonLength)));
const binaryOffset=28+jsonLength,primitive=athlete.meshes[0].primitives[0];
const bind=athlete.extras.bindPoints, palette=new Float32Array(bind.length*16);
function bytesFor(accessor){
 const v=athlete.bufferViews[accessor.bufferView];
 return athleteBytes.subarray(binaryOffset+(v.byteOffset||0),binaryOffset+(v.byteOffset||0)+v.byteLength);
}
function gpuBuffer(type,data){
 const buffer=gl.createBuffer();gl.bindBuffer(type,buffer);gl.bufferData(type,data,gl.STATIC_DRAW);return buffer;
}
const attrNames={POSITION:'P',NORMAL:'N',COLOR_0:'C',JOINTS_0:'J',WEIGHTS_0:'W',_MUSCLE:'G',_DEFINITION:'D'};
const attributes=Object.entries(primitive.attributes).map(([key,index])=>{
 const acc=athlete.accessors[index],size={SCALAR:1,VEC3:3,VEC4:4}[acc.type];
 return {name:attrNames[key],size,type:acc.componentType,normalized:!!acc.normalized,stride:athlete.bufferViews[acc.bufferView].byteStride||0,buffer:gpuBuffer(gl.ARRAY_BUFFER,bytesFor(acc))};
});
// The planted toe is constrained against the actual outsole at every calf-raise angle.
const positionBytes=bytesFor(athlete.accessors[primitive.attributes.POSITION]);
const restVertices=new Float32Array(positionBytes.buffer,positionBytes.byteOffset,positionBytes.byteLength/4);
const soleSamples=[];
for(let i=0;i<restVertices.length;i+=3){
 if(restVertices[i]<0 && restVertices[i+1]<bind[11][1]-.015)soleSamples.push([restVertices[i+1]-bind[11][1],restVertices[i+2]-bind[11][2]]);
}
function contactHeight(angle){
 const c=cos(angle),s=sin(angle);let bottom=0;
 for(const [y,z] of soleSamples)bottom=Math.max(bottom,z*s-y*c);return bottom;
}
const heelTable=Array.from({length:41},(_,i)=>contactHeight(i*.70/40));
function plantedAnkle(angle){const x=clamp(angle/.70*40,0,40),i=Math.floor(x);return heelTable[i]+((heelTable[i+1]??heelTable[i])-heelTable[i])*(x-i)}
const indexBytes=bytesFor(athlete.accessors[primitive.indices]);
const indices=new Uint16Array(indexBytes.buffer,indexBytes.byteOffset,indexBytes.byteLength/2);
const athleteIndices=gpuBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
const rg=athlete.accessors[primitive.attributes._MUSCLE],muscleBytes=bytesFor(rg);
const groupStride=athlete.bufferViews[rg.bufferView].byteStride||1;
const pickLists=Array.from({length:groups.length+1},()=>[]);
for(let i=0;i<indices.length;i+=3){
 const [a,b,c]=indices.subarray(i,i+3);
 const ga=muscleBytes[a*groupStride],gb=muscleBytes[b*groupStride],gc=muscleBytes[c*groupStride];
 pickLists[gb===gc?gb:ga].push(a,b,c);
}
const pickRanges=[];let startIndex=0;
for(const list of pickLists){pickRanges.push([list.length,startIndex*2]);startIndex+=list.length}
const pickIndices=gpuBuffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(pickLists.flat()));
const skeletonVertex=[
 'precision highp float;',
 'attribute vec3 P,N,C; attribute vec4 J,W; attribute float G,D;',
 'uniform mat4 bones['+bind.length+'], camera;uniform float anatomical,tints[19];',
 'varying mediump vec3 albedo,normal,world,rest;varying mediump float contour;varying mediump vec4 suit;',
 'void main(){mat4 skin=bones[int(J.x)]*W.x+bones[int(J.y)]*W.y+bones[int(J.z)]*W.z+bones[int(J.w)]*W.w;',
 'rest=P;world=(skin*vec4(P,1.)).xyz;normal=normalize(mat3(skin)*N);vec3 material=C;',
 // Bind-space fiber paths keep textile lines attached as the skeleton bends.
 'float side=abs(P.x);float fiber=side+.26*P.z+.09*P.y;',
 'if(G>0.5 && G<2.5)fiber=P.y+side*(.16+1.75*(P.y-.34));',
 'else if(G>2.5 && G<5.5)fiber=side+.45*P.y+1.8*(P.y-.42)*(P.y-.42)+.35*P.z;',
 'else if(G>5.5 && G<9.5)fiber=side-.52*P.y+.42*P.z;',
 'else if(G>9.5 && G<12.5)fiber=side+.46*P.y+.40*P.z;',
 'else if(G>12.5 && G<14.5)fiber=P.y+side*(G>13.5?.78:.13);',
 'float covered=step(.5,G)*step(-.76,P.y)*step(P.y,.49);',
 'suit=vec4(fiber,P.y,covered,D);',
 'if(covered>.5){float tint=tints[int(G+.5)];',
 'vec3 surface=mix(vec3(.235,.24,.27),vec3(.61,.62,.66),smoothstep(.0,.92,D));',
 'if(anatomical>.5 && anatomical<1.5 && tint>.5 && tint<1.5)surface=mix(vec3(.05,.31,.41),vec3(.50,.88,1.),D);',
 'if(anatomical>.5 && anatomical<1.5 && tint>1.5)surface=mix(surface,mix(vec3(.47,.69,.055),vec3(.80,1.,.25),D),smoothstep(0.,2.,tint));',
 'if(anatomical<.5)surface=mix(vec3(.49,.52,.55),surface,.10);material=surface;}albedo=material;contour=G>.5?tints[int(G+.5)]*.5:0.;gl_Position=camera*vec4(world,1.);}'
].join('\n');
const skeletonFragment=[
 'precision mediump float; varying mediump vec3 albedo,normal,world,rest;varying mediump float contour;varying mediump vec4 suit;uniform vec3 eye; uniform float pickId;uniform highp float anatomical;',
 'void main(){if(pickId>=0.){gl_FragColor=vec4(pickId/255.,0.,0.,1.);return;}',
 'vec3 n=normalize(normal),v=normalize(eye-world),key=normalize(vec3(-.50,.88,.64)),fill=normalize(vec3(.80,.33,.24));',
 'float diffuse=.48+.58*max(dot(n,key),0.)+.16*max(dot(n,fill),0.)+.13*max(dot(n,normalize(vec3(.24,.65,-.72))),0.);',
 'float edge=pow(1.-max(0.,dot(n,v)),2.8)*(.22+.45*max(n.y,0.));',
 'vec3 H=normalize(v+key); float nh=max(0.,dot(n,H)),nv=max(.01,dot(n,v)),nl=max(.0,dot(n,key)); float rough=mix(.5,.64,suit.z);float a2=pow(rough,4.);float q=nh*nh*(a2-1.)+1.;float spec=a2/(3.14159*q*q);float k=(rough+1.)*(rough+1.)*.125;float F=.045+.955*pow(max(0.,1.-dot(v,H)),5.);float gloss=spec*F*nl/(4.*mix(nv,1.,k)*mix(nl,1.,k));',
 'float rib=.5+.5*cos(940.*suit.x+1.3*sin(17.*suit.y));float bundles=.5+.5*cos(156.*suit.x+.65*sin(15.*suit.y));',
 'float textile=1.-suit.z*(.065*rib+.068*pow(bundles,5.)+.045*(1.-suit.w));',
 'float x=abs(rest.x),y=rest.y;float seam=1.;',
 'if(suit.z>.4 && rest.z>.02){',
 'if(y>.053 && y<.306 && x<.129){float width=.052+.14*y;float edgeDist=abs(x-width);float row=abs(fract((y+.003+.15*x)/.058)-.5)*.058;seam=min(min(x,edgeDist),x<width&&y>.123?row:abs(x-.105+.11*sin(18.*y)*.1));}',
 'if(y<-.07&&y>-.394){float mid=.11+.025*sin((y+.1)*9.);seam=min(seam,abs(abs(x-mid)-(.016+.024*sin((-y-.06)*9.))));}',
 'if(y>.285&&y<.43&&x<.17&&rest.z>.05){float pec=pow(abs((x-.085)/.082),2.35)+pow(abs((y-.357-.085*(x-.08))/(.066-.014*(x/.17)*(x/.17))),2.1);seam=min(seam,abs(pec-1.)*.027);}',
 '}',
 'textile*=.65+.35*smoothstep(.0002,.0032,seam);',
 'vec3 dye=albedo;',
 'if(anatomical>1.5)dye=mix(dye,mix(vec3(.5,.68,.06),vec3(.80,1.,.26),suit.w),smoothstep(.24,.72,contour));',
 'float waist=.046-.072*x;float hem=-.123+.09*x;',
 'if(x<.206 && y<waist && y>hem){float stitch=min(waist-y,y-hem);float insert=smoothstep(.11,.15,x);vec3 knit=mix(vec3(.215,.227,.259),vec3(.30,.32,.35),insert);if(stitch<.005)knit+=.115; if(y>waist-.021)knit*=.72;dye=mix(knit,dye,smoothstep(.2,.65,contour)*step(.5,anatomical));}',
 'vec3 lit=dye*textile*diffuse+vec3(.66,.75,.92)*edge+vec3(gloss*1.8)+vec3(.10,.105,.084)*pow(max(dot(n,normalize(vec3(.7,.5,-.6))),0.),5.);gl_FragColor=vec4(lit,1.);}'
].join('\n');
function linkSkin(){
 const program=gl.createProgram();
 for(const [type,source] of [[gl.VERTEX_SHADER,skeletonVertex],[gl.FRAGMENT_SHADER,skeletonFragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 return program;
}
const skinProgram=linkSkin(),skinUniform=name=>gl.getUniformLocation(skinProgram,name);
const skinU={camera:skinUniform('camera'),bones:skinUniform('bones[0]'),eye:skinUniform('eye'),anatomy:skinUniform('anatomical'),tints:skinUniform('tints[0]'),pick:skinUniform('pickId')};
for(const a of attributes)a.location=gl.getAttribLocation(skinProgram,a.name);
const rotateVector=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]);
function getRotation(m){return axes(m.slice(0,3),m.slice(4,7),m.slice(8,11),[0,0,0])}
function drive(a,b,parent,restStart,restEnd){
 const from=unit(rotateVector(parent,sub(restEnd,restStart))),to=unit(sub(b,a));
 const c=clamp(dot(from,to),-1,1),axis=cross(from,to),axisLength=len(axis);
 let spin;
 if(axisLength<.000001){if(c>0)spin=translate([0,0,0]);else{
   const u=unit(cross(from,Math.abs(from[0])>.8?[0,0,1]:[1,0,0]));
   const f=v=>sub(mul(u,2*dot(u,v)),v);spin=axes(f([1,0,0]),f([0,1,0]),f([0,0,1]),[0,0,0]);
 }}else{
   const u=mul(axis,1/axisLength),f=v=>add(add(mul(v,c),mul(cross(u,v),axisLength)),mul(u,dot(u,v)*(1-c)));
   spin=axes(f([1,0,0]),f([0,1,0]),f([0,0,1]),[0,0,0]);
 }
 const rotation=mm(spin,getRotation(parent));
 return fromBind(a,rotation,restStart);
}
function fromBind(worldPoint,orientation,bindPoint){
 const result=getRotation(orientation),offset=sub(worldPoint,rotateVector(result,bindPoint));
 result[12]=offset[0];result[13]=offset[1];result[14]=offset[2];return result;
}
let rigPose=null,skinMatrices=[];
function applyPose(pose){
 rigPose=pose;
 const root=pose.root,spineAngle=pose.spineBend||0,twist=pose.spineTwist||0;
 const spinal=(joint,amount,parent)=>{
  const t=twist*amount,rotation=axes([cos(t),0,-sin(t)],[0,1,0],[sin(t),0,cos(t)],[0,0,0]);
  return fromBind(pt(parent,bind[joint]),mm(mm(getRotation(parent),rotation),rx(spineAngle*amount)),bind[joint]);
 };
 const lumbar=spinal(1,.42,root),thorax=spinal(2,.58,lumbar),head=pose.head||thorax;
 const transforms=[root,lumbar,thorax,fromBind(pt(thorax,bind[3]),head,bind[3]),head];
 for(let i=0;i<2;i++){
  const l=pose.limbs[i],j=5+i*7;
  transforms[j]=drive(pt(thorax,bind[j]),l.shoulder,thorax,bind[j],bind[j+1]);
  transforms[j+1]=drive(l.shoulder,l.elbow,transforms[j],bind[j+1],bind[j+2]);
  // Treat equipment positions as grasp centres, offset the wrist toward the elbow.
  const grip=grips.find(({p,n,span})=>{
    const delta=sub(l.hand,p),along=dot(delta,n);
    return Math.abs(along)<(span||.045)&&len(sub(delta,mul(n,along)))<.025;
  });
  let wrist=l.hand,palm=l.palm;
  if(grip){
    const shaft=grip.n,arm=unit(sub(l.elbow,l.hand)),projected=sub(arm,mul(shaft,dot(arm,shaft)));
    if(len(projected)>.20){
      const up=unit(projected),ref=rotateVector(transforms[j+1],[1,0,0]);
      const across=mul(shaft,dot(shaft,ref)<0?-1:1),out=cross(across,up);
      palm=axes(across,up,out,[0,0,0]);
      wrist=add(add(l.hand,mul(up,.042)),mul(across,i===0?.01:-.01));
    }
  }
  transforms[j+2]=drive(l.elbow,wrist,transforms[j+1],bind[j+2],bind[j+3]);
  transforms[j+3]=fromBind(wrist,palm||transforms[j+2],bind[j+3]);
  transforms[j+4]=drive(l.hip,l.knee,root,bind[j+4],bind[j+5]);
  transforms[j+5]=drive(l.knee,l.ankle,transforms[j+4],bind[j+5],bind[j+6]);
  transforms[j+6]=fromBind(l.ankle,l.foot,bind[j+6]);
  const neutral=id==='map'||id==='squat'||id==='calf-raise'||id==='glute-bridge';
  const curl=grip?1:clamp(l.fingerCurl??(neutral?.08:.65),0,1),spread=clamp(l.fingerSpread??0,0,1),side=i===0?-1:1;
  for(let digit=0;digit<3;digit++){
   const joint=19+i*3+digit,amount=digit===2?-.38:grip?1.96:1.36,angle=side*spread*(digit===0?-.22:digit===1?.34:-.47);
   const widen=axes([cos(angle),sin(angle),0],[-sin(angle),cos(angle),0],[0,0,1],[0,0,0]);
   const baseRotation=mm(getRotation(transforms[j+3]),mm(widen,rx(-curl*amount)));
   transforms[joint]=fromBind(pt(transforms[j+3],bind[joint]),baseRotation,bind[joint]);
  }
 }
 skinMatrices=transforms;
 for(let j=0;j<transforms.length;j++)palette.set(transforms[j],j*16);
}
let glow=1;function drawSkin(camera,eye,picking){
 if(!rigPose)return;
 gl.useProgram(skinProgram);
 gl.uniformMatrix4fv(skinU.camera,false,camera);gl.uniformMatrix4fv(skinU.bones,false,palette);
 gl.uniform3fv(skinU.eye,eye);gl.uniform1f(skinU.anatomy,anatomy?(exploring?2:1):0);
 const main=primaryRegions||regionFamilies[primary]||[primary],helper=secondaryRegions||regionFamilies[secondary]||[secondary];
 gl.uniform1fv(skinU.tints,new Float32Array([0,...groups.map(g=>(g===selected||(selected==='Chest'&&g==='Upper chest'))?2*glow:main.includes(g)?2:helper.includes(g)?1:0)]));
 for(const a of attributes){if(a.location<0)continue;gl.enableVertexAttribArray(a.location);gl.bindBuffer(gl.ARRAY_BUFFER,a.buffer);gl.vertexAttribPointer(a.location,a.size,a.type,a.normalized,a.stride,0)}
 if(picking){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pickIndices);
  for(let g=0;g<pickRanges.length;g++){const [count,offset]=pickRanges[g];if(count){gl.uniform1f(skinU.pick,g);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,offset)}}}
 else{gl.uniform1f(skinU.pick,-1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,athleteIndices);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)}
 for(const a of attributes)if(a.location>=0)gl.disableVertexAttribArray(a.location);
 gl.useProgram(prog);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
}
`;

