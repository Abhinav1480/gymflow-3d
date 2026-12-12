/** Exercise stations assembled from cached stage geometry; no external downloads. */
export const motionEquipment = String.raw`
function padAt(center,half,angle,color=rubber){put(cube,mm(offsetRoot(center,angle),scale(...half)),color)}
function floorMat(z=0){box([0,.005,z],[.38,.005,.97],[.16,.22,.21])}
function seatAt(x,y,z,width=.208,len=.21){
  box([x,y-.035,z],[width,.035,len],rubber);
  box([x,.03,z],[width+.03,.03,len+.06],steel);
  box([x,y/2,z],[.034,y/2-.027,.045],steel);
}
function uprightSeat(back=true,z=0){
  seatAt(0,.454,z);
  if(back){
    box([0,.688,z-.13],[.173,.225,.039],rubber);
    box([0,.43,z-.178],[.029,.42,.027],steel);
  }
}
function guideBench(p){
  const root=p.root,decline=p.variant==='declineBar';
  const back=pt(root,[0,.275,-.139]),seat=pt(root,[0,-.095,-.116]);
  // Padding runs along the same local longitudinal axis as the athlete's spine.
  put(cube,mm(mm(root,translate([0,.275,-.139])),scale(.152,.347,.035)),rubber);
  put(cube,mm(mm(root,translate([0,-.095,-.116])),scale(.157,.117,.040)),rubber);
  for(const localY of [-.15,.49]){
    const top=pt(root,[0,localY,-.185]);
    rod([0,.042,top[2]],top,.03,steel);
    box([0,.027,top[2]],[.235,.027,.058],steel);
  }
  if(decline){
    rod([0,.11,.54],[0,.57,.54],.027,steel);
    rod([-.198,.585,.575],[.198,.585,.575],.057,rubber);
    rack(1.17,-.66,.49);
  }
}
function weightTower(x,z,height,t){
  box([x,.033,z],[.158,.033,.18],rubber);
  for(const s of [-1,1]){
    rod([x+s*.125,.07,z],[x+s*.125,height,z],.018,steel);
    rod([x+s*.055,.082,z],[x+s*.055,height-.055,z],.006,steel);
  }
  box([x,height,z],[.155,.025,.039],steel);
  for(let i=0;i<6;i++)box([x,.092+i*.033+(i>=3?.12*t:0),z],[.11,.014,.066],rubber);
}
function pulley(a,hand){
  rod(add(a,[-.022,0,0]),add(a,[.022,0,0]),.041,rubber);
  rod(a,hand,.005,steel);
}
function barHandle(hands,wide=false){
  const span=wide?.145:.039;
  rod(add(hands[0],[-span,0,0]),add(hands[1],[span,0,0]),.015,steel);
}
function ropeHandle(mid,hands){
  for(const hand of hands){rod(mid,hand,.011,rubber);oval(add(hand,[0,-.028,0]),[.020,.020,.020],lime)}
}
function cableBarStation(hands,p,t,z,y,rope=false,wide=false){
  weightTower(0,z+.18,Math.max(y+.03,1.43),t);
  const mid=mix(hands[0],hands[1],.5),start=[0,y,z];
  const end=rope?add(mid,[0,(y-mid[1])*.13,(z-mid[2])*.13]):mid;
  pulley(start,end);
  rod([0,y,z+.18],start,.024,steel);
  if(rope)ropeHandle(end,hands);else barHandle(hands,wide);
}
function wallPanel(z,y=1.08){
  // A horizontal rail and two uprights leave sightlines to the wrists.
  for(const s of [-1,1])box([s*.42,.80,z+.032],[.030,.80,.025],steel);
  box([0,y,z+.032],[.449,.14,.023],[.26,.34,.32]);
  for(const s of [-1,1])box([s*.42,.030,z],[.081,.030,.172],rubber);
}
function trackedLever(pivot,hand){
  const elbow=[pivot[0],(pivot[1]+hand[1])*.5,hand[2]+.09];
  rod(pivot,elbow,.025,steel);rod(elbow,hand,.020,steel);
  rod(add(hand,[-.060,0,0]),add(hand,[.060,0,0]),.020,rubber);
  oval(pivot,[.041,.041,.041],lime);
}
function extraEquipment(id,t,p){
  if(!p)return;
  if(atlasDefinitions[id]){atlasEquipment(p);return;}
  const {kind,variant:v,limbs,root}=p,hands=limbs.map(l=>l.hand);
  if(kind==='benchPress'){
    guideBench(p);
    if(v==='declineBar')barbell(mix(hands[0],hands[1],.5),.73);
    else for(const h of hands)dumbbell(h,[1,0,0]);
  }
  if(kind==='fly'){
    if(v==='pecDeck'){
      uprightSeat();weightTower(0,-.42,1.59,t);
      box([0,1.54,-.20],[.27,.025,.235],steel);
      for(let i=0;i<2;i++){
        const s=i*2-1,hand=hands[i],pivot=[s*.22,1.53,-.036],arm=[hand[0],1.39,hand[2]];
        rod(pivot,arm,.024,steel);rod(arm,hand,.019,steel);
        rod(add(hand,[0,-.085,0]),add(hand,[0,.072,0]),.024,rubber);
      }
    }else{
      for(let i=0;i<2;i++){
        const s=i*2-1;weightTower(s*.98,-.18,1.74,t);
        pulley([s*.94,1.72,-.15],hands[i]);rod(add(hands[i],[0,-.050,0]),add(hands[i],[0,.05,0]),.017,rubber);
      }
      rod([-.98,1.73,-.18],[.98,1.73,-.18],.022,steel);
    }
  }
  if(kind==='pushup'){if(v==='wall')wallPanel(.639,1.23);else floorMat(-.12);}
  if(kind==='horizontalPress'||kind==='row'&&v==='lever'){
    const row=kind==='row';uprightSeat(!row);
    if(row)box([0,.785,.17],[.145,.123,.037],rubber);
    weightTower(0,row?.79:-.50,1.47,t);
    for(let i=0;i<2;i++){
      const s=i*2-1,pivot=[s*.343,.30,row?.66:-.18];
      box([s*.343,.16,pivot[2]],[.03,.15,.038],steel);trackedLever(pivot,hands[i]);
    }
  }
  if(kind==='pulldown'){
    uprightSeat(false);cableBarStation(hands,p,t,.075,1.99,false,true);
    rod([-.195,.643,.22],[.195,.643,.22],.049,rubber);
    rod([0,.16,.30],[0,.641,.30],.025,steel);
  }
  if(kind==='pullup')rack(1.83,.04,.56);
  if(kind==='row'){
    if(v==='barbell')barbell(mix(hands[0],hands[1],.5),.67);
    if(v==='benchSupport'){
      const support=hands[0];seatAt(support[0],support[1]-.037,.20,.124,.35);dumbbell(hands[1],[0,0,1]);
    }
    if(v==='lowCable'){
      uprightSeat(false);cableBarStation(hands,p,t,.94,.66);
      for(const l of limbs)padAt(add(l.ankle,[0,.005,.117]),[.081,.105,.020],-.34);
    }
  }
  if(kind==='sweep'||kind==='facePull'||kind==='pushdown'||kind==='overheadExtension'&&v==='cable'){
    const behind=kind==='overheadExtension';
    const z=behind?-.59:.77,y=behind?.38:kind==='facePull'?1.53:1.87;
    cableBarStation(hands,p,t,z,y,v==='rope'||behind);
  }
  if(kind==='curl'){
    if(v==='standingBar')barbell(mix(hands[0],hands[1],.5),.56);
    else{
      uprightSeat(false);
      if(v==='preacher'){
        const a=mix(limbs[0].shoulder,limbs[0].elbow,.52),b=mix(limbs[1].shoulder,limbs[1].elbow,.52);
        const pad=add(mix(a,b,.5),[0,-.063,-.011]);
        padAt(pad,[.284,.039,.153],.79);
        rod([0,.09,pad[2]],[0,pad[1]-.045,pad[2]],.023,steel);
        for(const h of hands)dumbbell(h,[1,0,0]);
      }else dumbbell(hands[1],[1,0,0]);
    }
  }
  if(kind==='overheadExtension'&&v==='dumbbell')dumbbell(mix(hands[0],hands[1],.5),[0,1,0]);
  if(kind==='shoulderPress'||kind==='reverseFly'||kind==='gait'&&v==='farmer')
    for(const l of limbs)dumbbell(l.hand,l.gripAxis||(kind==='gait'?[0,0,1]:[1,0,0]));
  if(kind==='step'){
    box([0,.106,.312],[.299,.105,.203],rubber);
    box([0,.202,.312],[.302,.008,.205],[.47,.57,.38]);
  }
  if(kind==='kneeMachine'){
    const curl=v==='proneCurl';
    if(curl){
      seatAt(0,.448,.055,.209,.474);
      for(const h of hands)rod(add(h,[-.052,0,0]),add(h,[.052,0,0]),.019,rubber);
    }else uprightSeat();
    const shins=limbs.map(l=>mix(l.knee,l.ankle,.85));
    const roller=mix(shins[0],shins[1],.5),knee=limbs[1].knee;
    // Roller's centre stays one pad radius to the resisted side of the shin.
    const normal=unit(cross([1,0,0],sub(limbs[1].ankle,knee)));
    const pad=add(roller,mul(normal,curl?.049:-.049));
    rod(add(pad,[-.215,0,0]),add(pad,[.215,0,0]),.049,rubber);
    const pivot=[.282,knee[1],knee[2]],pin=[.282,pad[1],pad[2]];
    rod(pivot,pin,.024,steel);rod(pin,pad,.015,steel);oval(pivot,[.048,.048,.048],lime);
    box([.282,knee[1]/2,knee[2]],[.027,knee[1]/2,.038],steel);
    weightTower(.48,-.14,.96,t);rod(pivot,[.48,.52,-.14],.015,steel);
  }
  if(kind==='floorCore'||v==='catCow')floorMat(.02);
  if(v==='calfStretch')wallPanel(.603,1.16);
  if(v==='hamstringStretch')uprightSeat();
}
`;

