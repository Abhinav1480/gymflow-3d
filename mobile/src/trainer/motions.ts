import { atlasCore } from './atlasCore.ts';
import { atlasUpper } from './atlasUpper.ts';
import { atlasLower } from './atlasLower.ts';
import { atlasTrunk } from './atlasTrunk.ts';
import { atlasEquipment } from './atlasEquipment.ts';
import { atlasClips } from './atlasCatalog.ts';
import { extraClips } from './motionCatalog.ts';
import { motionEquipment } from './motionEquipment.ts';

/** World-space articulated poses, measured in metres, consumed by the skinned renderer. */
export const motions = 'const clipDefinitions='+JSON.stringify(extraClips)+';const atlasDefinitions='+JSON.stringify(atlasClips)+';'+String.raw`
const shoulderWidth=.196, hipWidth=.094, humerus=.290, forearm=.268, femur=.416, shin=.417;
const offsetRoot=(position,angle=0)=>mm(translate(position),rx(angle));
const aboutX=(root,point,angle)=>mm(mm(root,translate(point)),mm(rx(angle),translate(mul(point,-1))));
const aroundY=angle=>axes([cos(angle),0,-sin(angle)],[0,1,0],[sin(angle),0,cos(angle)],[0,0,0]);
const aroundZ=angle=>axes([cos(angle),sin(angle),0],[-sin(angle),cos(angle),0],[0,0,1],[0,0,0]);
const smooth01=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const between=(a,b,t)=>a+(b-a)*t;
function resolveChain(origin,target,pole,upper,lower){
  const direction=sub(target,origin),span=len(direction);
  const end=add(origin,mul(unit(span>.0001?direction:[0,-1,0]),clamp(span,Math.abs(upper-lower)+.001,upper+lower-.0005)));
  return [joint(origin,end,pole,upper,lower),end];
}
function armTo(l,target,pole){
  [l.elbow,l.hand]=resolveChain(l.shoulder,target,pole,humerus,forearm);
}
function legTo(l,target,pole,footAngle=0){
  [l.knee,l.ankle]=resolveChain(l.hip,target,pole,femur,shin);
  l.foot=offsetRoot(l.ankle,footAngle);
}
function armFK(l,upperDir,lowerDir){
  l.elbow=add(l.shoulder,mul(unit(upperDir),humerus));
  l.hand=add(l.elbow,mul(unit(lowerDir),forearm));
}
function legFK(l,upperDir,lowerDir,footAngle=0){
  l.knee=add(l.hip,mul(unit(upperDir),femur));
  l.ankle=add(l.knee,mul(unit(lowerDir),shin));
  l.foot=offsetRoot(l.ankle,footAngle);
}
// Height keeps the sole tangent to the floor while the heel rolls upward.
function ankleHeight(angle){return .030*cos(angle)+.055*sin(angle)+Math.hypot(.050*cos(angle),.113*sin(angle));}
function poseOrigin(kind,v,t,cycle) {
  if(kind==='benchPress')return [[0,v==='declineBar'?.65:.545,0],v==='declineBar'?-1.83:-.98];
  if(kind==='horizontalPress'||kind==='pulldown'||kind==='row'&&(v==='lowCable'||v==='lever')||kind==='fly'&&v==='pecDeck'||kind==='curl'&&(v==='preacher'||v==='concentration')||kind==='kneeMachine'&&v==='extension')
    return [[0,.55,0],v==='concentration'?.33:v==='preacher'?.14:kind==='pulldown'?-.14:0];
  if(kind==='row'&&(v==='barbell'||v==='benchSupport')||kind==='reverseFly')return [[0,.78,-.13],v==='benchSupport'?1.18:.99];
  if(kind==='pushup'){
    const wall=v==='wall',theta=wall?.16+.30*t:1.18+.27*t,footZ=wall?-.17:-.72;
    return [[0,(wall?.080:.119)+.815*cos(theta),footZ+.815*sin(theta)],theta];
  }
  if(kind==='pullup')return [[0,.865+.33*t,.015*t],-.04-.12*t];
  if(kind==='kneeMachine'&&v==='proneCurl')return [[0,.57,0],pi/2];
  if(kind==='floorCore'||v==='catCow')return v==='deadBug'?[[0,.136,.05],-pi/2]:[[0,.46,.0],1.55+(v==='catCow'?.15*(t-.5):0)];
  if(kind==='lunge')return [[0,.89-.29*t,-.10*t],.09+.06*t];
  if(kind==='step')return [[0,.87+.21*t,.11+.15*t],.10*(1-t)];
  if(kind==='gait')return [[0,.871+.013*cos(cycle*4*pi),0],.035];
  if(v==='calfStretch')return [[0,.85,.005+.035*t],.19+.075*t];
  if(v==='hamstringStretch')return [[0,.55,0],.16+.27*t];
  if(kind==='fly'&&v==='highCables')return [[0,.875,0],.16];
  return [[0,.895,0],kind==='sweep'?.20:kind==='facePull'?-.06:kind==='overheadExtension'?.07:0];
}
function extraPose(id,t,cycle=Math.acos(clamp(1-2*t,-1,1))/(2*pi)){
  if(atlasDefinitions[id])return atlasPose(id,atlasDefinitions[id][0],t,cycle);
  const definition=clipDefinitions[id];if(!definition)return null;
  const [kind,v]=definition;
  const [origin,tilt]=poseOrigin(kind,v,t,cycle);
  const root=offsetRoot(origin,tilt),floorPose=kind==='pushup'&&v!=='wall'||kind==='floorCore'||v==='catCow';
  const p={root,limbs:[],kind,variant:v,origin,tilt,t,cycle,
    camera:{target:[0,floorPose?.37:kind==='kneeMachine'?.67:kind==='pullup'?1.02:.87,0],yaw:floorPose?1.06:kind==='benchPress'?.96:.64,pitch:floorPose?.28:.12,distance:kind==='pullup'?4.95:4.25}};
  if(kind==='gait'||kind==='lunge'||kind==='step'||v==='wall'||v==='calfStretch')p.camera.yaw=1.23;
  if(kind==='pullup'||kind==='pulldown'){p.camera.target[1]=1.02;p.camera.distance=4.71;}
  if(kind==='row'||kind==='sweep'||kind==='facePull'||kind==='pulldown')p.camera.yaw=1.03;
  if(v==='catCow'){p.spineBend=.31*(2*t-1);p.head=aboutX(root,[0,.425,0],p.spineBend*.8);}
  for(const s of [-1,1]){
    const l={hip:pt(root,[s*hipWidth,0,0]),shoulder:pt(root,[s*shoulderWidth,.424,0])};
    const side=s>0?1:0, alternating=Math.pow(sin(pi*(cycle*2-side)),2)*((cycle<.5)===(s<0)?1:0);
    const stride=sin(cycle*2*pi+s*pi/2), swing=Math.max(0,sin(cycle*2*pi+(s<0?0:pi)));
    const local=(x,y,z)=>pt(root,[x,y,z]);
    legTo(l,[s*.13,.08,0],[s*.09,0,1]);
    armFK(l,[s*.12,-1,.04],[s*.05,-1,.16]);
    if(kind==='benchPress'){
      const decline=v==='declineBar';
      legTo(l,decline?[s*.14,.60,.57]:[s*.23,.08,.32],[s*.16,.7,.7]);
      const bottom=local(s*(decline?.28:.27),.34,.17);
      const top=add(l.shoulder,[s*(decline?.082:.014),.542,.021]);
      armTo(l,mix(bottom,top,t),[s,-.2,-.03]);
    }
    if(kind==='fly'){
      if(v==='pecDeck')legTo(l,[s*.172,.08,.32],[s*.05,0,1]);
      else legTo(l,[s*.17,.08,s*.135],[s*.09,0,1]);
      const a=1.47-1.22*t, up=v==='pecDeck'?0:.11-.24*t;
      armFK(l,[s*sin(a),up,cos(a)],[s*sin(a-.58),up+.025,cos(a-.58)]);
    }
    if(kind==='pushup'){
      const wall=v==='wall',end=wall?[s*.225,1.23,.618]:[s*(v==='narrow'?.148:.257),.054,.46];
      const ankle=wall?[s*.11,.08,-.17]:[s*.105,.119,-.72];
      legTo(l,ankle,[s*.04,-.15,1],wall?0:.48);
      armTo(l,end,[s*(v==='narrow'?.15:1.0),wall?-.75:.25,-1]);
    }
    if(kind==='horizontalPress'||kind==='pulldown'||kind==='row'&&(v==='lowCable'||v==='lever')){
      const row=kind==='row';
      legTo(l,[s*.153,row&&v==='lowCable'?.20:.08,row&&v==='lowCable'?.64:.34],[s*.08,0,1]);
      if(kind==='horizontalPress')armTo(l,local(s*(.285-.03*t),.31,.133+.394*t),[s,-.32,-.15]);
      if(kind==='pulldown')armTo(l,local(s*.328,.923-.588*t,.111+.064*t),[s,-.48,0]);
      if(row)armTo(l,local(s*(v==='lowCable'?.072:.213),.251-.047*t,.507-.404*t),[s*.32,-.48,-1]);
    }
    if(kind==='pullup'){
      armTo(l,[s*.296,1.83,.04],[s*.37,-.45,-.45]);
      legFK(l,[s*.04,-1,.11],[0,-.94,-.33],.20);
    }
    if(kind==='row'&&(v==='barbell'||v==='benchSupport')){
      legTo(l,[s*(v==='benchSupport'?.205:.16),.08,s*.053],[s*.08,0,1]);
      if(v==='benchSupport'&&s<0)armTo(l,[-.24,.59,.37],[-.24,-.12,-1]);
      else{
        const bottom=add(l.shoulder,[s*.025,-.539,.025]);
        const top=local(s*.245,.105,.194);
        armTo(l,mix(bottom,top,t),[s*.20,.12,-1]);
      }
    }
    if(kind==='sweep'){
      const a=2.61-2.38*t;
      armFK(l,[s*.06,-cos(a),sin(a)],[s*.04,-cos(a-.15),sin(a-.15)]);
    }
    if(kind==='curl'){
      const supported=v!=='standingBar';
      if(supported)legTo(l,[s*(v==='concentration'?.28:.154),.08,.31],[s*.3,0,1]);
      const angle=(v==='preacher'?.68:v==='concentration'?.30:.08)+t*(v==='preacher'?1.78:2.10);
      if(v==='concentration'&&s<0)armTo(l,[-.245,.595,.26],[-1,-.15,0]);
      else armFK(l,[v==='concentration'?-s*.30:s*.10,-1,v==='preacher'?.85:v==='concentration'?.50:.075],[s*.04,-cos(angle),sin(angle)]);
    }
    if(kind==='pushdown'){
      const a=1.71-1.54*t;
      armFK(l,[s*.06,-1,.054],[s*(v==='rope'?.04+.24*t:.02),-cos(a),sin(a)]);
    }
    if(kind==='overheadExtension'){
      const a=-1.30+2.72*t;
      armFK(l,[s*(v==='cable'?-.07:-.25),.96,-.10],[-s*(v==='cable'?.06:.35),sin(a),-cos(a)]);
    }
    if(kind==='shoulderPress'){
      const twist=v==='rotating';
      const bottom=local(s*(twist?.135:.288),.457,twist?.191:.101);
      const high=local(s*.185,.958,.067);
      armTo(l,mix(bottom,high,t),[s*(twist?.34+1.1*t:1),-.80,twist?.57*(1-t):.01]);
      l.gripAxis=twist?unit([cos(pi*.49*(1-t)),0,s*sin(pi*.49*(1-t))]):[1,0,0];
    }
    if(kind==='reverseFly'){
      const a=.13+1.24*t;
      armFK(l,[s*sin(a),-cos(a),.06],[s*sin(a+.15),-cos(a+.15),.19]);
    }
    if(kind==='facePull')armTo(l,mix(local(s*.074,.424,.522),local(s*.244,.578,.128),t),[s,0,-.16]);
    if(kind==='lunge'){
      const back=s>0,angle=back?.65*t:0;
      legTo(l,[s*.132,ankleHeight(angle),back?-.02-.57*t:.08],[s*.05,0,1],angle);
      armFK(l,[s*.13,-1,.22],[s*-.09,-.75,.65]);
    }
    if(kind==='step'){
      const lead=s<0,pass=smooth01((t-.2)/.8);
      legTo(l,[s*.13,lead?.29:.080+.21*pass+.082*sin(pi*pass),lead?.30:-.135+.407*pass],[s*.10,0,1]);
      armFK(l,[s*.08,-1,s*.24*t],[s*.10,-.81,.355+s*.30*t]);
    }
    if(kind==='kneeMachine'){
      if(v==='extension'){
        const a=.11+1.32*t;
        legFK(l,[s*.055,-.10,.99],[0,-cos(a),sin(a)],-.25*a);
        armTo(l,[s*.239,.52,.067],[s*.14,-.18,-1]);
      }else{
        const a=.075+1.65*t;
        legFK(l,[s*.04,0,-1],[0,sin(a),-cos(a)],1.60+a);
        armTo(l,[s*.181,.60,.69],[s*.4,-1,-.10]);
      }
    }
    if(kind==='floorCore'||v==='catCow'){
      if(v==='deadBug'){
        const armPhase=alternating,legPhase=Math.pow(sin(2*pi*cycle),2)-alternating;
        armFK(l,[s*.03,cos(1.32*armPhase),-sin(1.32*armPhase)],[s*.02,cos(1.40*armPhase),-sin(1.40*armPhase)]);
        legFK(l,[s*.06,cos(1.28*legPhase),sin(1.28*legPhase)],[0,-.09-.08*legPhase,1],-.60);
      }else{
        const armPhase=v==='birdDog'?alternating:0, legPhase=v==='birdDog'?Math.pow(sin(2*pi*cycle),2)-alternating:0;
        const knee=add(l.hip,[s*.02,-.404,-.086]);
        const standingAnkle=add(knee,[0,-.012,-.412]);
        legTo(l,mix(standingAnkle,add(l.hip,[s*.024,.028,-.824]),legPhase),[s*.05,-1,.2],1.65-.19*legPhase);
        armTo(l,mix([s*.214,.047,.48],add(l.shoulder,[s*.023,.075,.54]),armPhase),[s*.18,-.23,-1]);
      }
    }
    if(kind==='gait'){
      const march=v==='march',lift=march?.226:.082;
      const a=march?.012+lift*swing:.08*swing, footAngle=march?.02:.14*stride;
      legTo(l,[s*.105,ankleHeight(footAngle)+a,march?.18*swing:.214*stride],[s*.08,0,1],footAngle);
      const shoulderSwing=(v==='farmer'?.08:.38)*stride;
      armFK(l,[s*.11,-cos(shoulderSwing),-sin(shoulderSwing)],[s*.07,-.96,.16-shoulderSwing]);
    }
    if(v==='circles'){
      l.shoulder=add(l.shoulder,[s*.006*t,.030*sin(cycle*2*pi),.029*(1-cos(cycle*2*pi))]);
      armFK(l,[s*.115,-1,.035],[s*.05,-1,.10]);
    }
    if(v==='calfStretch'){
      const rear=s>0;
      legTo(l,[s*.14,.08,rear?-.34:.31],[s*.07,0,1]);
      armTo(l,[s*.214,1.16,.58],[s*.20,-.8,-.28]);
    }
    if(v==='hamstringStretch'){
      legTo(l,[s*.165,.08,s>0?.673:.225],[s*.09,0,1],s>0?-.26:0);
      armTo(l,[s*.162,.526,s>0?.309:.22],[s*.41,-.55,-.38]);
    }
    p.limbs.push(l);
  }
  return p;
}
`+motionEquipment+atlasCore+atlasUpper+atlasLower+atlasTrunk+atlasEquipment;

