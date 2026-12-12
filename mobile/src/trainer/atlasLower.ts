export const atlasLower = String.raw`
function atlasLower(p,l,s,{is,loc,step,lift,pulse,active}){
  const {kind,variant:k,t,cycle,mode}=p,si=(s+1)/2;
  const hold=(gear,axis=[1,0,0])=>{p.gear=gear;p.hands[si]=true;l.gripAxis=axis;l.fingerCurl=.75;};
  if(kind==='squatVariant'){
    const elevated=is('heel-elevated'),a=elevated?.25:0;
    legTo(l,[s*.174,ankleHeight(a),0],[s*.15,.03,1],a);
    if(is('front-squat')||is('thruster')||is('goblet')||is('medicine-ball')||is('landmine')){
      const combo=is('thruster')||is('to-press'),q=combo?clamp((t-.58)/.42,0,1):0;
      const start=loc(s*(is('goblet')||is('ball')||is('landmine')?.075:.175),.407,.128);
      const top=loc(s*(is('ball')?.092:.178),is('landmine')?.766:.958,is('landmine')?.38:.07);
      armTo(l,mix(start,top,q),[s*.30,is('front-squat')?.3:-1,.65]);
      hold(is('barbell')?'barbell':is('goblet')?'goblet':is('ball')?'medicineBall':is('landmine')?'landmine':'dumbbells');
    }else if(is('smith')||k==='box-squat'){
      if(is('smith')){armTo(l,loc(s*.317,.453,-.093),[s*.16,-1,-.13]);hold('barbell');p.smith=true;}
      else armTo(l,loc(s*.115,.239,.248),[s*.30,-.80,-.12]);
    }else if(k==='squat-to-reach'){
      const q=clamp((t-.47)/.53,0,1);
      armTo(l,mix(loc(s*.164,.199,.276),loc(s*.203,.953,.079),q),[s*.29,-1,-.05]);
    }else if(k==='hack-squat-machine'){
      armTo(l,loc(s*.231,.458,.06),[s*.75,-.55,.16]);p.prop='hack';
    }else armTo(l,loc(s*.157,.22,.258),[s*.27,-1,-.06]);
    if(k==='wall-sit')p.prop='backWall';
    if(k==='box-squat'||k==='sit-to-stand')p.prop='squatBox';
    if(elevated)p.prop='wedges';return;
  }
  if(kind==='split'){
    const back=k==='walking-lunge'?(cycle<.5?s<0:s>0):s<0,elev=is('rear-foot'),fore=is('forward')||is('walking'),fixed=is('split'),drive=k==='reverse-lunge-to-knee-lift';
    const q=drive?clamp(1.52-2.30*t,0,1):k==='walking-lunge'?sin(cycle*2*pi)**2:t;
    const z=fixed?(back?-.38:.23):fore?(back?-.18:.03+.40*q):(back?-.04-.50*q:.10);
    const lat=k==='lateral-lunge';
    const angle=back&&!lat?.47*q:0;
    if(drive&&back&&t>.65){
      const u=smooth01((t-.65)/.35);legFK(l,[0,-cos(1.38*u),sin(1.38*u)],[0,-1,-.03],.02);
    }else legTo(l,[s*(lat?.15+.262*q:.143),elev&&back?.36:ankleHeight(angle),lat?.02:z],[s*(lat?.42:.11),.02,1],elev&&back?1.5:angle);
    if(k==='dumbbell-split-squat')hold('dumbbells',[0,0,1]);
    else armTo(l,loc(s*.110,.259,.218),[s*.25,-.88,.01]);
    if(elev)p.prop='rearBench';return;
  }
  if(kind==='steps'){
    const q=is('down')?1-t:t,lateral=is('lateral'),drive=is('knee-drive'),lead=s<0;
    const pass=smooth01((q-.14)/.86),stepHeight=.213;
    const x=lateral?(lead?.046:-.235+.39*pass):s*.13,z=lateral?.10:lead?.30:-.121+.396*pass;
    if(drive&&!lead){
      const ankle=[x,.08+.39*pass,.02+.32*pass];legTo(l,ankle,[s*.15,.19,1],.05);
    }else legTo(l,[x,.08+(lead?stepHeight:stepHeight*pass+.062*sin(pi*pass)),z],[s*.08,.04,1]);
    armFK(l,[s*.08,-1,s*.19*q],[s*.10,-.80,.37+s*.27*q]);
    p.prop=lateral?'lateralStep':'step';return;
  }
  if(kind==='legMachine'){
    const seated=mode==='seated',curl=is('curl'),band=is('band'),one=is('single-leg');
    if(is('leg-press')){
      const calf=is('calf'),a=calf?.47*t:0;
      if(one&&!active)legTo(l,[s*.16,.15,.24],[s*.17,.2,1]);
      else legTo(l,[s*.153,.822+(calf?.015:.168)*t,.489+(calf?.015:.104)*t],[s*.105,0,1],-2.23+a);
      armTo(l,add(p.origin,[s*.235,.083,.111]),[s*.17,-1,-.38]);p.prop='legSled';return;
    }
    if(k==='standing-single-leg-curl'){
      if(active)legFK(l,[s*.056,-1,.019],[0,-cos(1.62*t),-sin(1.62*t)],.11+1.15*t);
      armTo(l,[s*.204,1.15,.38],[s*.18,-1,-.22]);p.prop='standingCurl';return;
    }
    if(k==='prone-band-leg-curl'){
      const a=.07+1.58*t;legFK(l,[s*.03,.015,-1],[0,sin(a),-cos(a)],1.58+a);
      armTo(l,add(l.shoulder,[s*.13,.02,.25]),[s*.6,.02,-1]);
    }else if(!one||active){
      const a=curl?1.39-1.56*t:.105+1.33*t;
      legFK(l,[s*.042,-.09,1],[0,-cos(a),sin(a)],-.25*a);
      armTo(l,[s*.23,.51,.097],[s*.13,-.42,-1]);
    }
    p.prop=band?'ankleBand':'legRoller';return;
  }
  if(kind==='hingeVariant'){
    const one=is('single-leg')||is('kickstand'),wide=is('sumo'),supported=is('supported');
    if(one&&s<0&&!is('kickstand')){
      legFK(l,[-.048,-cos(1.16*t),-sin(1.16*t)],[0,-cos(1.26*t),-sin(1.26*t)],.29*t);
    }else if(is('back-extension'))legTo(l,[s*.122,.193,-.473],[s*.13,-.20,1],.29);
    else legTo(l,[s*(wide?.282:.151),.08+(one&&s<0?.033:0),one&&s<0?-.19:0],[s*.14,0,1],one&&s<0?.18:0);
    if(is('good-morning')||is('back-extension')){
      armTo(l,loc(-s*.063,.325,.142),[s*.33,-.61,.03]);
      if(is('band'))p.prop='goodMorningBand';if(is('back-extension'))p.prop='backExtension';
    }else if(supported){
      if(s<0)armTo(l,[-.353,1.03,.277],[-.33,-.38,-1]);p.prop='support';
    }else{
      const kb=is('kettlebell'),betweenLegs=is('pull-through');
      const hand=add(l.shoulder,[s*(kb||betweenLegs?-.128:.035),-.521,betweenLegs?-.15:0]);
      armTo(l,hand,[s*.15,-.12,-1]);
      hold(kb?'goblet':is('trap')?'trap':is('cable')?(betweenLegs?'rope':'cableBar'):is('barbell')?'barbell':'dumbbells',is('dumbbell')?[0,0,1]:[1,0,0]);
      p.anchor=[0,.11,betweenLegs?-.88:.80];if(is('elevated'))p.prop='bellRiser';
    }
    return;
  }
  if(kind==='bridgeVariant'){
    const curls=is('leg-curl')||is('hamstring-curl'),thrust=is('thrust'),march=is('marching'),long=is('long-lever')||is('heel-dig'),walk=is('walkout');
    const raised=(is('single-leg')&&s<0)||march&&pulse>.001;
    const span=curls?.91-.264*t:long?.897:walk?.671+.161*(s<0?t:clamp(2*t-.7,0,1)):.641;
    const ball=is('ball');
    // A heel slide must stay grounded. A ball supports the feet at the top of the sphere.
    const ankleY=ball?.396:.084;
    if(raised){
      const q=march?pulse:1;
      legTo(l,[s*.127,ankleY+.38*q,span-.39*q],[s*.08,1,.13],-.14);
    }else{
      const x=is('frog')?.082:is('banded')?.192:.145;
      legTo(l,[s*x,ankleY,span],[s*(is('frog')?1.6:.16),1,.08],long||curls?-.23:0);
    }
    if(is('barbell')||is('dumbbell')){
      armTo(l,loc(s*.15,.008,.14),[s*.42,-1,-.10]);p.gear=is('barbell')?'hipBar':'hipDumbbell';
    }else if(thrust)armTo(l,loc(-s*.046,.32,.13),[s,-.44,-.17]);
    p.prop=thrust?'thrustBench':ball?'heelBall':is('sliding')?'sliders':'mat';
    if(is('banded'))p.miniBand=true;return;
  }
  if(kind==='hipIsolation'){
    if(k==='quadruped-hip-extension'){
      if(s>0)legFK(l,[s*.07,-cos(1.53*t),-sin(1.53*t)],[0,sin(1.55*t),-cos(1.55*t)],1.50+1.24*t);
      p.prop='mat';return;
    }
    if(mode==='side'){
      const clam=is('clamshell'),opening=s<0?t:0;
      if(clam){
        const kneeGoal=add(l.hip,[.015,.175*opening,.353]);
        legTo(l,add(l.hip,[.434,-.002,.285]),[.20,.10+2.4*opening,1],1.63);
      }else legFK(l,[.03,.51*opening,.995],[.02,.52*opening,1],-pi/2);
      p.miniBand=is('banded');p.prop='mat';return;
    }
    if(is('seated')){
      legFK(l,[s*(.12+.60*t),-.12,1],[s*.03,-1,.17],0);
      armTo(l,[s*.25,.52,.06],[s*.15,-.46,-1]);p.prop='abductor';return;
    }
    if(s>0){
      const side=is('abduction'),a=.06+.58*t;
      legFK(l,[side?s*sin(a):.03,-cos(a),side?.035:-sin(a)],[side?s*sin(a):0,-cos(a),side?.025:-sin(a)],.08*t);
    }
    armTo(l,[s*.195,1.17,.38],[s*.16,-1,-.21]);p.prop='standingHip';return;
  }
  if(kind==='calfVariant'){
    const seated=mode==='seated',a=is('hold')?.49+.035*t:.56*t,raised=is('step')?.12:0,one=is('single-leg');
    if(is('plantar')){
      legFK(l,[s*.09,-.14,1],[0,-.35,1],-.77+.72*t);
      armTo(l,loc(s*.121,.126,.259),[s*.13,-1,.02]);p.prop='footBand';return;
    }
    if(one&&!active){if(seated)legTo(l,[s*.174,.116,.245],[s*.15,.03,1]);else legFK(l,[s*.13,-.93,.35],[0,-.88,-.47],.22);}
    else legTo(l,[s*.128,ankleHeight(a)+raised,seated?.34:0],[s*.13,0,1],a);
    if(is('dumbbell')){
      if(seated){armTo(l,add(l.knee,[0,.098,-.037]),[s*.19,-1,-.13]);hold('dumbbells');}
      else hold('dumbbells',[0,0,1]);
    }else if(is('smith')){
      armTo(l,loc(s*.317,.453,-.093),[s*.16,-1,-.13]);hold('barbell');p.smith=true;
    }else if(is('machine')){armTo(l,loc(s*.22,.25,.18),[s*.29,-.8,0]);p.prop=seated?'seatedCalf':'standingCalf';}
    else if(is('supported')){armTo(l,[s*.19,1.18,.39],[s*.24,-.87,-.15]);p.prop='support';}
    if(raised)p.prop='calfStep';return;
  }
  if(kind==='carry'||kind==='stride'){
    const suitcase=is('suitcase'),holdStill=is('hold'),march=is('march'),jog=is('jog'),heel=is('heel-walk'),toe=is('toe-walk'),jack=is('jack'),sled=is('sled'),shift=is('shuffle')||is('step-touch')||is('band-walk')||is('monster');
    const q=holdStill?.025:1,angle=toe?.52:heel?-.33:jog?.17:.12*step*q;
    let ankle=[s*.124,ankleHeight(angle)+lift*(march?.222:jog?.17:.073)*q,step*(march?.115:.208)*q];
    if(shift){ankle=[s*(.17+.17*t),.084+.064*lift,is('monster')?.169*step:0];}
    if(jack){
      const spread=k==='jumping-jack'?t:pulse;
      ankle=[s*(.122+.27*spread),.080+(k==='jumping-jack'?.10*sin(pi*t):.051*lift),0];
    }
    if(is('heel-dig'))ankle=[s*.12,.08+.025*lift,.25*Math.max(0,step)];
    if(is('treadmill'))ankle[1]+=.15+.065*ankle[2];
    legTo(l,ankle,[s*.11,0,1],angle);
    if(k==='front-rack-carry'){
      armTo(l,loc(s*.202,.419,.098),[s*.23,-.35,1]);hold('kettlebells');
    }else if(k==='farmer-carry-with-trap-bar'){
      armTo(l,add(l.shoulder,[s*.055,-.544,0]),[s*.2,-.50,-1]);hold('trap');
    }else if(suitcase){
      armFK(l,[s*.13,-1,.037],[s*.06,-1,.095]);if(s>0)hold('dumbbells',[0,0,1]);
    }else if(sled){
      armTo(l,[s*.217,k==='sled-push'?1.13:.86,k==='sled-push'?.64:.37],[s*.32,-1,-.24]);p.prop=k==='sled-push'?'pushSled':'dragSled';
    }else if(jack){
      const a=.13+2.55*t;armFK(l,[s*sin(a),-cos(a),.055],[s*sin(a+.105),-cos(a+.105),.07]);
    }else{
      const swing=(jog?.57:.34)*step*q;
      armFK(l,[s*.10,-cos(swing),-sin(swing)],[s*.072,jog?-.21:-.92,(jog?.94:.21)-.36*step]);
    }
    if(is('treadmill'))p.prop='treadmill';if(is('band-walk')||is('monster'))p.miniBand=true;return;
  }
}
`;
