import assert from 'node:assert/strict';
import { stage } from '../src/trainer/stage.ts';
import { motions } from '../src/trainer/motions.ts';
import { routines } from '../src/trainer/routines.ts';
import { exercises } from '../src/exerciseCatalog.ts';
import { extraClips } from '../src/trainer/motionCatalog.ts';
import { atlasClips } from '../src/trainer/atlasCatalog.ts';

const math=stage.slice(stage.indexOf('const pi='),stage.indexOf("const vertex="));
const getPose=new Function(math+motions+';return extraPose;')();
const drawEquipment=new Function(math+`
const rubber=[],steel=[],lime=[],shoe=[],base=null,cube={},ball={},tube={},seen=[];
const capture=(...args)=>{for(const x of args.flat(Infinity)){if(typeof x==='number'&&!Number.isFinite(x))throw Error('Invalid equipment coordinates')}seen.push(args)};
const put=capture,box=capture,rod=capture,oval=capture,dumbbell=capture,rack=capture,barbell=capture;
`+motions+';return (id,t,p)=>{seen.length=0;extraEquipment(id,t,p);return seen.length} ')();
const candidates=Object.keys({...extraClips,...atlasClips});
const extent=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const diagnostics={floor:[],still:[],wide:[]};
for(const e of exercises)assert.ok(routines.some(r=>r[0]===e.id),'Unmapped catalog exercise: '+e.id);
for(const id of candidates){
  let start='',changed=false,minY=10;
  let gearFrames=0;
  for(let i=0;i<=24;i++){
    const phase=i/24,t=(1-Math.cos(phase*2*Math.PI))/2,p=getPose(id,t,phase);
    assert.equal(p.limbs.length,2,id);
    assert.ok(p.root.every(Number.isFinite),id);
    gearFrames+=drawEquipment(id,t,p);
    const snapshot=JSON.stringify([p.root,p.head,p.spineBend,p.spineTwist,...p.limbs.flatMap(l=>[l.shoulder,l.elbow,l.hand,l.hip,l.knee,l.ankle,l.foot,l.palm,l.fingerCurl,l.fingerSpread])]);
    if(i===0)start=snapshot;else changed ||= snapshot!==start;
    for(const l of p.limbs){
      for(const point of [l.hip,l.knee,l.ankle,l.shoulder,l.elbow,l.hand]){
        assert.ok(point.every(Number.isFinite),id+' invalid joint');minY=Math.min(minY,point[1]);
      }
      for(const [a,b,target] of [[l.hip,l.knee,.416],[l.knee,l.ankle,.417],[l.shoulder,l.elbow,.29],[l.elbow,l.hand,.268]]){
        assert.ok(Math.abs(extent(a,b)-target)<.004,id+' length '+extent(a,b));
      }
    }
  }
  if(minY<-.018)diagnostics.floor.push([id,+minY.toFixed(2)]);
  if(!changed)diagnostics.still.push(id);
}
console.log('Checked '+candidates.length+' additional demonstrations through 25 phases against '+exercises.length+' catalog records.');
console.log(JSON.stringify(diagnostics));
assert.deepEqual(diagnostics.floor,[],'A joint passed below the floor');
assert.deepEqual(diagnostics.still,[],'No pose change');

