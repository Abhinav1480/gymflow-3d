export const atlasTrunk = String.raw`
function atlasTrunk(p,l,s,{is,loc,step,lift,pulse,active}){
  const {kind,variant:k,t,cycle,mode,root}=p,si=(s+1)/2,a=cycle*2*pi;
  const hold=(gear,axis=[1,0,0])=>{p.gear=gear;p.hands[si]=true;l.gripAxis=axis;l.fingerCurl=.75;};
  if(kind==='wrist'){
    const flex=is('wrist-curl'),rotate=is('pronation')||is('supination'),deviate=is('deviation'),pinch=is('plate'),squeeze=is('squeeze')||is('gripper'),spread=is('finger');
    if(s<0&&!is('barbell')){if(mode==='seated')armTo(l,[-.161,.54,.25],[-.34,-.45,-1]);return;}
    const hx=s*.155, angle=flex?.54*(2*t-1)*(is('reverse')?-1:1):0;
    if(pinch){armFK(l,[s*.112,-1,.018],[s*.07,-1,.083]);l.shoulder[1]+=.004*t;hold('pinchPlate',[0,0,1]);}
    else if(squeeze||spread){
      armTo(l,add(l.shoulder,[s*.025,-.28,.239]),[s*.15,-1,-.1]);hold(spread?'fingerBand':is('gripper')?'gripper':'rolledTowel');
      l.fingerCurl=spread?.48*(1-t):.16+.80*t;l.fingerSpread=spread?.15+.85*t:.03;
      l.palm=mm(translate(l.hand),rx(-.81));
    }else{
      l.elbow=add(l.shoulder,[s*.02,-.278,.08]);
      l.hand=add(l.elbow,[s*.008,-.040,.264]);
      const twist=rotate?(is('pronation')?-1:1)*1.36*(2*t-1):is('reverse')?pi:0;
      l.palm=mm(translate(l.hand),mm(rx(-pi/2+angle),mm(aroundY(twist),aroundZ(deviate?.45*(2*t-1):0))));
      hold(is('barbell')?'smallBar':rotate||deviate?'leverBell':'dumbbells',
        rotate?[cos(twist),sin(twist),0]:deviate?[sin(.50*t),cos(.50*t),0]:[1,0,0]);
      l.gripOffset=[0,.062*sin(angle),.055*cos(angle)];
    }
    return;
  }
  if(kind==='plank'&&is('side-plank')){
    const lower=s>0,hipLift=is('hip-lift'),bent=is('bent-knee');
    const knee=[s*.015,.093+(lower?0:.10),.39];
    if(bent)legTo(l,add(knee,[0,.024,.398]),[0,-1,.2],1.48);
    else legTo(l,[0,.083+(lower?0:.096),.83],[0,.07,1],-1.30);
    if(lower){const drop=clamp(l.shoulder[1]-.051,.02,humerus-.001);
      l.elbow=add(l.shoulder,[-Math.sqrt(humerus*humerus-drop*drop),-drop,0]);
      l.hand=add(l.elbow,[forearm,0,0]);}
    else armTo(l,add(l.hip,[0,.037,.075]),[.46,.62,.18]);
    p.prop='mat';return;
  }
  if(kind==='pallof'){
    const chop=is('chop'),liftUp=is('low-to-high');
    let from=[s*.041,0,.18],to=[s*.046,0,.515],y=.33;
    if(chop||liftUp){
      const dir=chop?1:-1;
      from=[s*.023-.27,dir*.23,.237];to=[s*.023+.28,-dir*.21,.267];
      p.spineTwist=.20*(2*t-1);
    }
    const goals=mix(from,to,t);armTo(l,loc(goals[0],y+goals[1],goals[2]),[s*.50,-.86,-.12]);
    hold('sideCable',[0,1,0]);p.anchor=[-.73,chop?1.58:liftUp?.13:mode==='halfKneel'?.81:1.16,.06];return;
  }
  if(kind==='supineCore'){
    if(is('cable-crunch')){
      armTo(l,loc(s*.124,.548,.089),[s*.43,-.67,.12]);hold('rope');p.anchor=[0,1.79,.33];p.spineBend=.30*t;p.head=aboutX(root,[0,.43,0],.18*t);return;
    }
    if(is('seated-knee-tuck')){
      legFK(l,[s*.096,.1+.64*t,1],[0,-.49-.42*t,1-.47*t],-.34);
      armTo(l,[s*.199,.46,-.071],[s*.21,-.23,-1]);return;
    }
    if(is('curl-up')||is('crunch')){
      const reverse=is('reverse'),ball=is('ball');
      if(reverse){
        legFK(l,[s*.045,.84,.44-.90*t],[0,-.02,1],-.62);
        p.spineBend=-.18*t;
      }else{
        legTo(l,[s*.15,.08,ball?.40:.63],[s*.05,1,.4]);
        armTo(l,loc(-s*.056,.322,.129),[s*.43,-.44,.15]);
        p.spineBend=.40*t;p.head=aboutX(root,[0,.40,0],.36*t);
      }
      p.prop=ball?'backBall':'mat';return;
    }
    const armOnly=is('arm-reach'),heelTap=is('heel-tap'),slide=is('leg-slide'),ball=is('ball-press');
    const armPhase=pulse,legPhase=Math.max(0,sin(a)**2-pulse);
    if(slide)legTo(l,[s*.14,.083,.625+.275*legPhase],[s*.07,1,0]);
    else if(heelTap)legFK(l,[s*.055,cos(.94*legPhase),sin(.94*legPhase)],[0,-.22-.45*legPhase,.98-.29*legPhase],-.12);
    else{
      const v=armOnly?0:legPhase;
      legFK(l,[s*.055,cos(1.26*v),sin(1.26*v)],[0,-.12-.05*v,1],-.48);
    }
    if(!heelTap&&!slide)armFK(l,[s*.04,cos(1.42*armPhase),-sin(1.42*armPhase)],[s*.02,cos(1.44*armPhase),-sin(1.44*armPhase)]);
    if(ball&&armPhase<.035)armTo(l,[s*.11,.435,.071],[s*.35,.23,.60]);
    p.prop=ball?'deadBugBall':'mat';return;
  }
  if(kind==='quadruped'){
    const reach=is('arm-reach'),kick=is('leg-reach'),crawl=is('crawl'),hover=is('hover');
    if(reach||crawl){
      const goal=reach?add(l.shoulder,[s*.03,.035,.540]):[s*.212,.055+.06*pulse,.485+.115*step];
      armTo(l,reach?mix([s*.21,.05,.479],goal,pulse):goal,[s*.24,-.44,-1]);
    }
    if(kick||crawl||hover){
      const ext=Math.max(0,sin(a)**2-pulse);
      const goal=kick?mix(add(l.hip,[s*.031,-.411,-.457]),add(l.hip,[s*.02,.02,-.82]),ext):[s*.142,.12+(crawl?.074*ext:0),-.45+(crawl?-.15*step:0)];
      legTo(l,goal,[s*.08,-1,.33],hover||crawl?.49:1.54);
      if(hover){l.shoulder=add(l.shoulder,[0,.011*t,0]);armTo(l,[s*.209,.054,.475],[s*.20,-.22,-1]);}
    }
    p.prop='mat';return;
  }
  if(kind==='stretchLeg'){
    const q=.82+.14*t;
    if(is('quad-stretch')){
      const side=mode==='side',moving=side?s<0:s>0;
      if(moving){
        if(side)legFK(l,[.03,0,1],[-sin(1.84*q),.03,cos(1.84*q)],1.59);
        else legFK(l,[.046,-1,.038],[0,-cos(2.19*q),-sin(2.19*q)],1.48);
        armTo(l,l.ankle,[s*.32,-.4,-1]);
      }else if(!side){armTo(l,[-.37,1.17,.26],[-.25,-1,-.30]);p.prop='support';}
    }else if(k==='supine-hamstring-strap-stretch'){
      if(s>0)legFK(l,[.075,cos(.39-.15*t),sin(.39-.15*t)],[0,cos(.44-.15*t),sin(.44-.15*t)],-.50);
      else legFK(l,[-.06,.02,1],[0,-.11,1],-pi/2);
      armTo(l,loc(s*.13,.169,.284),[s*.32,-1,-.08]);p.prop='strap';
    }else if(is('figure-four')){
      const lying=mode==='supine';
      if(s>0){
        const planted=lying?[-.109,.441,.328]:[-.124,.559,.307];
        legTo(l,planted,[1,lying?.69:.35,.29],-.76);
      }else if(lying)legFK(l,[-.074,.87,.46-.24*t],[0,-.09,1],-.54);
      armTo(l,lying?[-.091+s*.06,.401,.284]:[s*.12,.583,.27],[s*.32,-.38,-.4]);
    }else if(k==='seated-butterfly-stretch'){
      legTo(l,[s*.040,.12,.446],[s,.05,.26],-.39);
      armTo(l,[s*.07,.17,.369],[s*.50,-1,.25]);
    }else if(k==='half-kneeling-hip-flexor-stretch'){
      if(s>0)legFK(l,[.03,-1,-.12-.23*t],[0,-.03,-1],1.62);
      armTo(l,loc(s*.124,.075,.081),[s*.44,-.41,-.1]);p.prop='mat';
    }else if(k==='adductor-rock-back'){
      if(s>0)legTo(l,[.678,.083,.07],[.15,.05,1]);
    }else if(k==='standing-hamstring-stretch'){
      legTo(l,[s*.135,.080,s>0?.332:-.063],[s*.07,.28,1],s>0?-.18:0);
      armTo(l,add(l.knee,[0,.09,-.092]),[s*.32,-.38,-.27]);
    }else if(is('ankle-rock')||is('soleus')){
      legTo(l,[s*.145,.08,s>0?.296:-.26],[s*.06,0,1]);
      armTo(l,[s*.19,1.175,.573],[s*.21,-1,-.15]);p.prop='wall';
    }else if(k==='ankle-circles'&&s>0){
      legTo(l,[.155,.265,.243],[.09,.05,1]);
      l.foot=mm(offsetRoot(l.ankle,.22*sin(a)),aroundZ(.26*cos(a)));
    }
    return;
  }
  if(kind==='stretchArm'){
    if(k==='open-book-rotation'){
      legTo(l,add(l.hip,[.34,.025,.41]),[.7,.02,.3],1.52);
      const q=s<0?t:0;
      armFK(l,[cos(q*2.62),sin(q*2.62),-.08],[cos(q*2.64),sin(q*2.64),-.09]);p.spineTwist=.34*t;p.prop='mat';
    }else if(k==='thread-the-needle'){
      if(s>0)armTo(l,mix([.211,.053,.47],[-.294,.062,.447],t),[.30,-1,-.22]);p.spineTwist=.24*t;p.prop='mat';
    }else if(k==='seated-thoracic-rotation'){
      armTo(l,loc(-s*.08,.307,.134),[s*.54,-.19,-.10]);p.spineTwist=.38*(2*t-1);
      const rot=mm(mm(root,translate([0,.16,0])),mm(aroundY(p.spineTwist),translate([0,-.16,0])));
      l.shoulder=pt(rot,[s*shoulderWidth,.424,0]);armTo(l,pt(rot,[-s*.087,.31,.135]),[s*.48,-.22,-.2]);
    }else if(k==='wall-slide'){
      const y=1.15+.28*t;
      armTo(l,[s*.226,y+.170,.39],[s*.39,-1,.93]);p.prop='facingWall';
    }else if(k==='doorway-chest-stretch'){
      armFK(l,[s,.045,.122+.11*t],[s*.02,1,.028]);p.prop='doorway';
    }else if(k==='cross-body-shoulder-stretch'){
      const cross=.86+.1*t;
      armTo(l,s<0?[.252,1.222,.164]:[-.008,1.20,.189],[s*cross,-.25,.14]);
    }else if(k==='overhead-triceps-stretch'){
      if(s>0)armFK(l,[.01,.99,-.085],[.015,-.88,-.46+.075*t]);
      else armTo(l,[.164,1.57,-.035],[-.47,.78,.02]);
    }else{
      const flex=k==='wrist-flexor-stretch';
      if(s>0){armFK(l,[-.12,.02,.98],[-.16,.01,1]);l.palm=mm(translate(l.hand),rx(-pi/2+(flex?-.58:.58)*qStretch(t)));}
      else armTo(l,[.142,1.26,.49],[s*.18,-1,.1]);
    }
    return;
  }
  if(kind==='cardioMachine'){
    const crank=a+(s>0?pi:0),rec=is('recumbent'),bike=is('cycling'),ell=is('elliptical');
    if(bike){
      const center=rec?[0,.32,.471]:[0,.241,.096],radius=rec?.137:.149;
      const pedal=add(center,[s*.152,radius*cos(crank),radius*sin(crank)]);
      legTo(l,add(pedal,[0,.064,-.045]),[s*.15,.16,1],.12*sin(crank));
      armTo(l,rec?[s*.239,.53,.08]:[s*.215,1.08,.479],[s*.35,-.68,-.1]);p.prop=rec?'recBike':'bike';
    }else if(ell){
      const z=.105+.274*step,y=.193+.076*lift;
      legTo(l,[s*.158,y,z],[s*.13,-.03,1],.095*step);
      armTo(l,[s*.225,1.24+.065*step,.375-.152*step],[s*.26,-.46,-.31]);p.prop='elliptical';
    }else{
      legTo(l,[s*.148,.205,.54],[s*.14,.266,1],-.38);
      const far=add(l.shoulder,[s*.015,-.16,.511]),near=loc(s*.139,.241,.184);
      armTo(l,mix(far,near,smooth01((t-.38)/.62)),[s*.33,-.10,-1]);p.prop='erg';
    }
  }
}
const qStretch=t=>.76+.15*t;
`;
