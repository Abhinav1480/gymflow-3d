import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {athleteGlb} from '../src/trainer/athleteData.ts';

const glb=readFileSync(new URL('../assets/athlete.glb',import.meta.url));
const jsonLength=glb.readUInt32LE(12);
const gltf=JSON.parse(glb.toString('utf8',20,20+jsonLength));
const binary=glb.subarray(28+jsonLength);
const primitive=gltf.meshes[0].primitives[0];
test('press grip contacts the shaft around its circumference and stays inside the collars',()=>{
  const {mesh,radius,handle}=gltf.extras.pressGrip;
  const prim=gltf.meshes[mesh].primitives[0];
  const points=Array.from({length:gltf.accessors[prim.attributes.POSITION].count},(_,i)=>{
    const [x,y,z]=sample(prim.attributes.POSITION,i);
    assert(Math.abs(x)<.062,'fist reaches a weight collar');
    return [y-handle[1],z-handle[2]];
  });
  const contacts=new Set();
  for(let i=0;i<gltf.accessors[prim.indices].count;i+=3){
    const tri=[0,1,2].map(k=>points[sample(prim.indices,i+k)[0]]);
    const y=tri[0][0]+tri[1][0]+tri[2][0],z=tri[0][1]+tri[1][1]+tri[2][1];
    // A separating tangent plane proves clearance across the entire face.
    for(const [u,v] of tri){
      assert((u*y+v*z)/Math.hypot(y,z)>=radius-1e-7,'finger intersects handle');
      if(Math.hypot(u,v)-radius<.00012)contacts.add((u<0?2:0)+(v<0?1:0));
    }
  }
  assert.equal(contacts.size,4,'incomplete wrap');
});
function sample(index,vertex){
  const accessor=gltf.accessors[index],view=gltf.bufferViews[accessor.bufferView];
  const size={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[accessor.type];
  const bytes={5121:1,5123:2,5126:4}[accessor.componentType];
  const offset=(view.byteOffset??0)+(accessor.byteOffset??0)+vertex*(view.byteStride??size*bytes);
  return Array.from({length:size},(_,i)=>{
    const p=offset+i*bytes;
    return bytes===4?binary.readFloatLE(p):bytes===2?binary.readUInt16LE(p):binary.readUInt8(p);
  });
}
test('offline transport equals the complete weighted GLB; all vertices have normalized influences',()=>{
  assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);assert.deepEqual(Buffer.from(athleteGlb,'base64'),glb);
  const a=primitive.attributes,count=gltf.accessors[a.POSITION].count;
  assert.equal(gltf.skins.length,1);assert.equal(gltf.skins[0].joints.length,25);
  const used=new Set(),muscles=new Set();let blended=0;
  for(let v=0;v<count;v++){
    const bones=sample(a.JOINTS_0,v),weights=sample(a.WEIGHTS_0,v);
    assert.equal(weights.reduce((sum,w)=>sum+w,0),255);
    assert(bones.every(i=>i<25));bones.forEach((i,j)=>{if(weights[j])used.add(i)});
    if(weights.filter(w=>w>0).length>1)blended++;
    assert(sample(a.POSITION,v).every(Number.isFinite));assert(Math.abs(Math.hypot(...sample(a.NORMAL,v))-1)<.001);
    muscles.add(sample(a._MUSCLE,v)[0]);
  }
  assert(blended>count*.20);assert.equal(used.size,25);assert.equal(muscles.size,19);
  for(let j=0;j<25;j++){
    const inverse=sample(gltf.skins[0].inverseBindMatrices,j);
    gltf.extras.bindPoints[j].forEach((p,k)=>assert(Math.abs(p+inverse[12+k])<.00001));
  }
});
test('body triangles share one closed surface from head to fingertips and feet',()=>{
  const count=gltf.accessors[primitive.attributes.POSITION].count,indexCount=gltf.accessors[primitive.indices].count;
  const parent=Array.from({length:count},(_,i)=>i),edges=new Map();
  const root=i=>{while(i!==parent[i]){parent[i]=parent[parent[i]];i=parent[i]}return i};
  for(let i=0;i<indexCount;i+=3){
    const f=Array.from({length:3},(_,j)=>sample(primitive.indices,i+j)[0]);
    assert.equal(new Set(f).size,3);
    for(let j=0;j<3;j++){
      const a=f[j],b=f[(j+1)%3],key=Math.min(a,b)*count+Math.max(a,b);
      assert(a<count);parent[root(a)]=root(b);edges.set(key,(edges.get(key)??0)+1);
    }
  }
  assert.equal(new Set(parent.map(root)).size,1);assert([...edges.values()].every(n=>n===2));
});
