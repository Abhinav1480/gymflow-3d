import {relief} from './relief.ts';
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
// The explorer scene has shared vertex storage and consecutive index ranges.
// Batch the visible surface and use the named ranges for the offscreen ID pass.
// The relief shader refines hits at fibre boundaries inside each triangle.
const atlasRanges=athlete.scenes[1].nodes.flatMap(nodeIndex=>{
 const m=athlete.meshes[athlete.nodes[nodeIndex].mesh];
 if(!m)return [];
 const region=explorerGroups[m.extras.group]?.[0];
 return m.primitives.map(p=>{
  const a=athlete.accessors[p.indices];
  return [groups.indexOf(region)+1,a.count,a.byteOffset||0];
 });
});
const pickLists=Array.from({length:groups.length+1},()=>[]);
if(!cfg.explorer)for(let i=0;i<indices.length;i+=3){
 const [a,b,c]=indices.subarray(i,i+3);
 const ga=muscleBytes[a*groupStride],gb=muscleBytes[b*groupStride],gc=muscleBytes[c*groupStride];
 pickLists[gb===gc?gb:ga].push(a,b,c);
}
const pickRanges=[];let startIndex=0;
for(const list of pickLists){pickRanges.push([list.length,startIndex*2]);startIndex+=list.length}
const pickIndices=gpuBuffer(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(pickLists.flat()));
const skeletonVertex=[
 'precision highp float;',
 'attribute vec3 P,N; attribute vec4 J,W;',
 'uniform mat4 bones['+bind.length+'], camera; uniform float inAtlas;',
 'varying highp vec3 normal,world,rest;',
 'void main(){mat4 skin=bones[int(J.x)]*W.x+bones[int(J.y)]*W.y+bones[int(J.z)]*W.z+bones[int(J.w)]*W.w;',
 'vec3 point=P;float shoeFit=inAtlas*(1.-smoothstep(-.823,-.769,P.y));',
 'point.z*=1.-.157*shoeFit;point.x-=shoeFit*.15*(P.x-sign(P.x)*.116);',
 // Give the fitted shorts a little thickness before skinning. Leave the arms clear.
 'if(abs(P.x)<.21 && P.y>-.2 && P.y<.1){',
 'float hem=P.y+.175-.028*smoothstep(.09,.19,abs(P.x));',
 'float waist=.064+.014*smoothstep(.02,.16,abs(P.x))-P.y;',
 'float cloth=smoothstep(-.012,.012,min(hem,waist));',
 'point+=N*cloth*(.005+.005*smoothstep(.015,.14,waist));}',
 'rest=P;world=(skin*vec4(point,1.)).xyz;normal=normalize(mat3(skin)*N);gl_Position=camera*vec4(world,1.);}'
].join('\n');
const skeletonFragment=(gl.getExtension('OES_standard_derivatives')?'#extension GL_OES_standard_derivatives : enable\n':'')+`+JSON.stringify(relief)+String.raw`;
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
const skinU={fill:skinUniform('fillProgress'),closed:skinUniform('closedPalm'),atlas:skinUniform('inAtlas'),camera:skinUniform('camera'),bones:skinUniform('bones[0]'),light:skinUniform('light'),eye:skinUniform('eye'),anatomy:skinUniform('anatomical'),tints:skinUniform('tints[0]'),pick:skinUniform('pickId')};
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
let glow=1;function drawSkin(camera,eye,picking,azimuth){
 if(!rigPose)return;
 gl.useProgram(skinProgram);
 gl.uniform1f(skinU.closed,id==='dumbbell-chest-press'?1:0);gl.uniform1f(skinU.atlas,exploring?1:0);gl.uniformMatrix4fv(skinU.camera,false,camera);gl.uniformMatrix4fv(skinU.bones,false,palette);
 gl.uniform3fv(skinU.eye,eye);gl.uniform3fv(skinU.light,unit([.76*sin(azimuth-.57),.78,.76*cos(azimuth-.57)]));gl.uniform1f(skinU.anatomy,anatomy?(exploring?2:1):0);
 const main=primaryRegions||regionFamilies[primary]||[primary],helper=secondaryRegions||regionFamilies[secondary]||[secondary];
 gl.uniform1f(skinU.fill,glow);gl.uniform1fv(skinU.tints,new Float32Array([0,...groups.map(g=>(g===selected||(exploring&&explorerGroups[selected]?.includes(g))||(!exploring&&selected==='Chest'&&g==='Upper chest'))?2:main.includes(g)?2:helper.includes(g)?1:0)]));
 for(const a of attributes){if(a.location<0)continue;gl.enableVertexAttribArray(a.location);gl.bindBuffer(gl.ARRAY_BUFFER,a.buffer);gl.vertexAttribPointer(a.location,a.size,a.type,a.normalized,a.stride,0)}
 if(picking&&cfg.explorer){
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,athleteIndices);
  for(const [g,count,offset] of atlasRanges){gl.uniform1f(skinU.pick,g);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,offset)}
 }else if(picking){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pickIndices);
  for(let g=0;g<pickRanges.length;g++){const [count,offset]=pickRanges[g];if(count){gl.uniform1f(skinU.pick,g);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,offset)}}}
 else{gl.uniform1f(skinU.pick,-1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,athleteIndices);gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)}
 for(const a of attributes)if(a.location>=0)gl.disableVertexAttribArray(a.location);
 gl.useProgram(prog);gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(norm);
}
`;

