export const atlasCore = String.raw`
function atlasPosture(kind,k,t,cycle){
  const is=word=>k.includes(word);
  const breathe=.005*(1-cos(cycle*2*pi));
  // Bind the chest axis to its support plane; limbs solve in world space.
  let mode='stand',o=[0,.895,0],angle=0,roll=0;
  if(kind==='bench'||kind==='chestFly'&&is('dumbbell')||kind==='pullover'&&is('dumbbell')||kind==='elbowExt'&&(is('lying')||is('floor')||is('incline'))){
    mode='bench';angle=is('incline')?-.985:is('decline')?-1.82:-pi/2;
    o=[0,is('floor')?.148:is('decline')?.649:.552,0];
  }else if(kind==='push'||kind==='plank'||k==='renegade-row'){
    mode='prone';
    const kneel=is('knee')||is('kneeling'), forearm=is('forearm')||is('ball');
    if(is('side-plank')){
      mode='side';angle=-1.31;roll=pi/2;
      o=[0,.30+(k==='side-plank-hip-lift'?.12*t:breathe),.04];
    }else{
      const support=is('incline')?.35:0, feet=is('decline')?.35:0;
      const bent=kind==='push'?t:0;
      angle=1.18+.26*bent-.34*(support/.35)+.30*(feet/.35)+(forearm?.17:0);
      const ankle=feet+.122, span=kneel?.415:.812;
      o=[0,(kneel?.065:ankle)+span*cos(angle),-.72+span*sin(angle)+(kneel?.31:0)];
      if(k==='inchworm-walkout'){angle=1.20-.22*t;o=[0,between(.72,.44,t),between(-.20,.04,t)];}
    }
  }else if(kind==='hang'||kind==='dip'){
    const rise=kind==='dip'?(is('dip')?-.145*t:0):is('scapular')?.055*t:is('knee-raise')?0:.32*t;
    o=[0,(kind==='dip'?.88:.865)+rise,0];angle=kind==='dip'?.08:-.04-.07*t;mode='suspend';
  }else if(kind==='suspendedRow'){
    const suspension=is('suspension'), bent=is('bent-knee');
    angle=suspension?-.59+.23*t:-1.13+.24*t;
    const radius=bent?.48:.81,baseFoot=bent?.44:.69;
    o=[0,.081+radius*cos(angle),baseFoot+radius*sin(angle)];mode='inverted';
  }else if(k==='bird-dog-row'||kind==='quadruped'||k==='quadruped-hip-extension'||k==='adductor-rock-back'||k==='thread-the-needle'){
    mode='quad';angle=1.54;o=[0,.454+(is('bear')?.065:0),k==='adductor-rock-back'?-.16*t:0];
  }else if(kind==='bridgeVariant'){
    mode='bridge';
    const elevated=is('thrust'), grounded=is('heel-dig'), ball=is('ball');
    const progress=is('walkout')||is('marching')||is('sliding')||is('ball-leg')?.72+.06*t:grounded?.20+.06*t:t;
    const shoulderY=elevated?.49:ball?.19:.126;
    const delta=(elevated?-.255:-.02)+(elevated?.255:.205)*progress;
    angle=-pi/2-Math.asin(clamp(delta/.424,-.91,.91));
    o=[0,shoulderY+delta,elevated?-.283+.424*Math.cos(Math.asin(delta/.424)):.14];
  }else if(kind==='hipIsolation'&&is('lying')||is('clamshell')||k==='side-lying-external-rotation'||k==='open-book-rotation'||k==='side-lying-quad-stretch'){
    mode='side';o=[0,.237,.125];angle=-pi/2;roll=pi/2;
  }else if((kind==='supineCore'&&!is('cable')&&!is('seated'))||is('supine-')&&kind==='stretchLeg'){
    mode='supine';o=[0,k==='stability-ball-crunch'?.555:.144,.12];angle=-pi/2;
    if(is('crunch')||is('curl-up'))angle+=.18*t;
  }else if(is('front-foot-')||is('half-kneeling')||is('tall-kneeling')||is('kneeling')||k==='band-lat-pulldown'||k==='cable-crunch'){
    mode=is('half-kneeling')?'halfKneel':'kneel';o=[0,.472,0];angle=k==='cable-crunch'?.22+.40*t:.025;
  }else if(kind==='squatVariant'){
    mode='squat';
    const rise=k==='wall-sit'?.78+breathe: (is('thruster')||is('squat-to-'))?clamp((1.0-t)*1.35,0,1):k==='sit-to-stand'?1-t:t;
    o=[0,.899-.345*rise,is('hack')?-.14+.11*rise:-.198*rise];angle=is('hack')?-.39:k==='wall-sit'?-.19:.25*rise;
  }else if(kind==='split'){
    mode='split';const drop=k==='reverse-lunge-to-knee-lift'?clamp(1.52-2.3*t,0,1):t;
    o=[k==='lateral-lunge'?.275*drop:0,.892-.263*drop,k==='forward-lunge'||k==='walking-lunge'?.165*drop:-.073*drop];angle=.09+.095*drop;
  }else if(kind==='steps'){
    mode='step';const lift=is('down')?1-t:t;o=[is('lateral')?-.11+.17*lift:0,.857+.204*lift,.093+.16*lift];angle=.11*(1-lift);
  }else if(kind==='hingeVariant'||is('kickback')||kind==='rowing'&&(is('bent-over')||is('barbell-row')||is('landmine'))){
    mode='hinge';const q=kind==='hingeVariant'?t:1;
    if(is('back-extension')){o=[0,.836,.03];angle=.53+.70*t;}
    else{o=[0,.887-.126*q,-.153*q];angle=(is('single-leg')?1.25:is('good-morning')?.88:1.06)*q;}
  }else if(is('chest-supported')||k==='seal-row'||k==='spider-curl'||k==='prone-y-raise'||k==='prone-w-raise'||k==='prone-band-leg-curl'){
    mode='chestBench';angle=k==='seal-row'||k==='prone-band-leg-curl'?pi/2:.92;
    o=[0,k==='seal-row'?.81:k==='prone-band-leg-curl'?.155:.650,0];
  }else if(is('incline')&&kind==='curlVariant'){
    mode='recline';angle=-.51;o=[0,.56,0];
  }else if(kind==='cardioMachine'){
    mode='cardio';angle=k==='recumbent-cycling'?-.48:k==='stationary-cycling'?.30:k==='rowing-ergometer'?.25-.48*t:.05;
    o=[0,k==='recumbent-cycling'?.48:k==='rowing-ergometer'?.43:k==='elliptical-trainer'?.99:.83,k==='rowing-ergometer'?.10-.39*t:0];
  }else if(k==='seated-butterfly-stretch'){
    mode='floorSit';o=[0,.146,0];angle=.09+.14*t;
  }else if(is('seated')||is('preacher')||is('lat-pulldown')||is('machine-pullover')||is('machine-shoulder')||is('machine-lateral')||k==='reverse-pec-deck'||kind==='wrist'&&!(is('plate')||is('gripper')||is('finger')||is('towel'))||k==='single-leg-leg-extension'||is('sitting')||k==='band-plantar-flexion'){
    mode='seated';o=[0,.547,0];angle=is('preacher')?.22:is('pulldown')?-.13:k==='seated-knee-tuck'?-.28:0;
  }else if(kind==='legMachine'&&is('leg-press')){
    mode='sled';angle=-.63;o=[0,.49,0];
  }else if(kind==='carry'||kind==='stride'){
    const bob=.014*cos(cycle*4*pi);
    const jack=k==='jumping-jack'?.108*sin(pi*t):0;
    o=[kind==='stride'?.077*sin(cycle*2*pi):0,.869+bob+jack,k==='backward-sled-drag'?-.08:0];
    angle=k==='sled-push'?.56:k==='backward-sled-drag'?-.30:.035;
    if(k==='incline-treadmill-walk')o[1]+=.15;
  }else if(kind==='calfVariant'){
    const a=is('hold')?.49+.035*t:.56*t,level=is('step')?.12:0;
    o=[0,.885+(ankleHeight(a)-.080)+level-(is('bent-knee')?.095:0),0];
  }else if(kind==='stretchLeg'||kind==='stretchArm'){
    if(is('hamstring-stretch'))angle=.23+.24*t;
    if(is('soleus')||is('ankle-rock')){angle=.16+.08*t;o=[0,.85-.025*t,.05+.05*t];}
  }
  if(kind==='plank'&&!is('hip-lift'))o=add(o,[0,breathe,0]);
  if(k==='seated-figure-four-stretch')angle=.08+.18*t;
  const root=mm(offsetRoot(o,angle),aroundY(roll));
  const viewY=mode==='quad'||mode==='prone'||mode==='side'||mode==='supine'?.38:mode==='bridge'?.45:mode==='suspend'?1.04:mode==='kneel'||mode==='halfKneel'?.70:.86;
  const focusHands=kind==='wrist'||kind==='rotation';
  const cameraY=focusHands?(mode==='seated'?.84:mode==='side'?.33:1.09):viewY;
  const sideCamera=kind==='split'||kind==='steps'||kind==='verticalPull'||kind==='elbowExt'||kind==='calfVariant'||k==='wall-slide'||k==='hack-squat-machine'||k==='standing-soleus-stretch'||k==='knee-to-wall-ankle-rock';
  return {root,kind,variant:k,mode,origin:o,tilt:angle,t,cycle,limbs:[],props:[],hands:[false,false],
    camera:{target:[focusHands?.08:0,cameraY,focusHands?.08:0],yaw:sideCamera?1.15:['prone','side','quad','inverted','bridge','supine','cardio','sled'].includes(mode)?1.02:.61,pitch:mode==='side'||mode==='prone'||mode==='supine'?.29:.12,distance:focusHands?2.85:mode==='suspend'?4.86:4.20}};
}
function atlasBaseLimbs(p,l,s){
  const {mode,root,variant:k}=p,loc=(x,y,z)=>pt(root,[x,y,z]);
  legTo(l,[s*.127,.08,0],[s*.09,0,1]);armFK(l,[s*.10,-1,.025],[s*.06,-1,.115]);
  if(mode==='seated'||mode==='recline'||mode==='bench'||mode==='cardio')
    legTo(l,[s*.168,.08,.345],[s*.16,0,1]);
  if(mode==='chestBench'){
    if(k==='seal-row'||k==='prone-band-leg-curl')legFK(l,[s*.025,0,-1],[0,-.052,-1],1.62);
    else legTo(l,[s*.19,.08,-.27],[s*.09,0,1]);
  }
  if(mode==='kneel'||mode==='halfKneel'){
    if(mode==='halfKneel'&&s<0)legTo(l,[s*.16,.08,.392],[s*.10,0,1]);
    else legFK(l,[s*.035,-1,-.06],[0,-.03,-1],1.60);
  }
  if(mode==='quad'){
    legFK(l,[s*.03,-1,-.07],[0,-.045,-1],1.60);
    armTo(l,[s*.214,.052,.483],[s*.18,-.17,-1]);
  }
  if(mode==='supine'||mode==='bridge'){
    legTo(l,[s*.141,.081,.668],[s*.04,1,0]);
    armFK(l,[s*.21,-.035,.98],[s*.085,.015,1]);
  }
  if(mode==='side'){
    legFK(l,sub(loc(s*.091,-.42,.12),l.hip),sub(loc(s*.091,-.78,.22),loc(s*.091,-.42,.12)),pi/2);
    armFK(l,[s*.08,.0,-1],[.12,.12,-1]);
  }
}
function atlasPose(k,kind,t,cycle){
  if(k==='paused-push-up'){const movement=cycle<.36?cycle/.36:cycle<.64?1:(1-cycle)/.36;t=smooth01(movement);}
  if(k==='eccentric-sliding-leg-curl'){const movement=cycle<.24?cycle/.24:(1-cycle)/.76;t=smooth01(movement);}
  if(k==='brisk-walk'||k==='easy-jog-in-place'){cycle=(cycle*2)%1;t=(1-cos(cycle*2*pi))/2;}
  const p=atlasPosture(kind,k,t,cycle);
  const root=p.root,is=word=>k.includes(word),loc=(x,y,z)=>pt(root,[x,y,z]);
  for(const s of [-1,1]){
    const side=s>0?1:0,l={hip:loc(s*hipWidth,0,0),shoulder:loc(s*shoulderWidth,.424,0)};
    atlasBaseLimbs(p,l,s);
    const a=2*pi*cycle,step=cos(a)*(s<0?1:-1),lift=Math.max(0,sin(a)*(s<0?1:-1));
    const pulse=(cycle<.5)===(s<0)?sin(a)**2:0;
    const active=!is('single-arm')&&!is('single-leg')||s>0;
    atlasUpper(p,l,s,{is,loc,step,lift,pulse,active});
    atlasLower(p,l,s,{is,loc,step,lift,pulse,active});
    atlasTrunk(p,l,s,{is,loc,step,lift,pulse,active});
    p.limbs.push(l);
  }
  return p;
}
`;
