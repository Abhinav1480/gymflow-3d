// Press-only hand variant. Local +Y follows the forearm, +Z points toward
// the feet and local -X is the thumb side. One attachment is mirrored.
export const press = String.raw`
const pressSpec=athlete.extras.pressGrip;
let closedGrip=null;
function loadGrip(){
 if(closedGrip)return closedGrip;
 const prim=athlete.meshes[pressSpec.mesh].primitives[0];
 const floats=i=>{
  const b=bytesFor(athlete.accessors[i]);
  return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);
 };
 const p=floats(prim.attributes.POSITION),n=floats(prim.attributes.NORMAL);
 const data=new Float32Array(p.length*2);
 for(let j=0;j<p.length;j+=3){
  data.set(p.subarray(j,j+3),j*2);
  data.set(n.subarray(j,j+3),j*2+3);
 }
 closedGrip={buf:gpuBuffer(gl.ARRAY_BUFFER,data),count:athlete.accessors[prim.indices].count,
  index:gpuBuffer(gl.ELEMENT_ARRAY_BUFFER,bytesFor(athlete.accessors[prim.indices]))};
 return closedGrip;
}
const wristWrap=loft([[-.016,.024],[-.016,.032],[-.014,.0345],[.009,.033],[.011,.032],[.012,.023]],36);
const pressChildren=[-1,1].map((side,i)=>{
 const bone=8+i*7;
 // This orthogonal bind alignment is its own inverse. The mesh and handle
 // are siblings below the wrist, never interpolated as independent objects.
 const palm=axes([0,0,-side],[0,-1,0],[-side,0,0],[0,0,0]);
 const local=mm(translate(bind[bone]),mm(palm,scale(side,1,1)));
 return {bone,palm,side,local,handle:translate(pressSpec.handle)};
});
function pressArm(shoulder,side,t){
 const angle=-.17+1.67*t;
 const elbow=add(shoulder,[side*.293*.84*cos(angle),.293*sin(angle),.293*Math.sqrt(1-.84*.84)*cos(angle)]);
 return {elbow,hand:add(elbow,[0,.264,0])};
}
function attachPressWeights(){
 for(const node of pressChildren){
  node.world=mm(skinMatrices[node.bone],node.local);
  base=node.world;
  put(loadGrip(),translate([0,0,0]),[.45,.458,.483]);
  // A fitted wrap overlaps the seam between the pose variant and skinned wrist.
  put(wristWrap,translate([0,-.012,0]),[.31,.32,.34]);
  node.weightWorld=mm(node.world,node.handle);
  base=node.weightWorld;
  rod([-.098,0,0],[.098,0,0],pressSpec.radius,steel);
  for(const s of [-1,1]){
   const disc=(a,b,r,c)=>rod([s*a,0,0],[s*b,0,0],r,c);
   disc(.062,.072,.024,steel);
   disc(.071,.122,.068,rubber);
   disc(.122,.125,.052,[.105,.112,.13]);
   disc(.125,.127,.017,steel);
  }
 }
 base=translate([0,0,0]);
}
`;
