export const atlasUpper = String.raw`
function atlasUpper(p,l,s,{is,loc,step,lift,pulse,active}){
  const {kind,variant:k,t,cycle,root,mode}=p;
  const si=(s+1)/2;
  const grip=(gear,axis=[1,0,0])=>{p.gear=gear;p.hands[si]=true;l.gripAxis=axis;l.fingerCurl=.76};
  const pull=(from,to,q,pole=[s*.26,-.37,-1])=>armTo(l,mix(from,to,q),pole);
  if(kind==='bench'||kind==='chestFly'&&is('dumbbell')){
    const floor=is('floor'), fly=kind==='chestFly',bar=is('barbell')||is('smith')||is('close-grip');
    p.bench=!floor;p.rack=bar&&!floor;p.smith=is('smith');
    if(floor)legTo(l,[s*.16,.08,.67],[s*.06,1,0]);
    if(is('decline'))legTo(l,[s*.148,.585,.57],[s*.10,.8,.6]);
    let q=is('alternating')?1-pulse:t;
    if(is('single-arm')&&!active){armFK(l,[s*.39,-.14,.94],[s*.07,0,1]);return;}
    if(fly){
      const a=1.28*(1-t)+.11;
      const axis=unit([s*sin(a),cos(a),.08]);
      armFK(l,axis,unit([s*sin(a-.28),cos(a-.28),.07]));
      grip('dumbbells',[0,0,1]);return;
    }
    const width=is('close-grip')?.171:is('squeeze')?.069:is('neutral')?.209:.268;
    const bottom=loc(s*width,.337,floor?.175:.190),top=add(l.shoulder,[s*(is('squeeze')?-.121:bar?width-.196:-.045),.541,.021]);
    pull(bottom,top,q,[s*(is('close-grip')?.32:1),-.28,-.32]);
    grip(bar?'barbell':'dumbbells',is('neutral')||is('squeeze')?[0,0,1]:[1,0,0]);return;
  }
  if(kind==='push'||kind==='plank'&&!(is('side-plank'))||k==='renegade-row'){
    const knee=is('knee')||is('kneeling'),bench=is('incline')||is('decline'),elev=is('decline')?.35:0,forearm=is('forearm')||is('ball-plank');
    const ankleY=elev+.122;
    if(knee){
      const fixedKnee=[s*.113,.066,-.42],ank=add(fixedKnee,[0,.088,-.407]);
      legTo(l,ank,[0,-1,.1],1.53);
    }else legTo(l,[s*(k==='renegade-row'?.253:.12),ankleY,-.72],[s*.14,-.2,1],.48);
    const hand=[s*(is('close-grip')?.146:.244),(is('incline')?.35:0)+.053,(is('incline')?.33:.467)+(is('staggered')?s*.108:0)];
    if(forearm){
      const ball=is('ball'),elbow=[s*.157,ball?.38:.047,.435];
      const drop=clamp(l.shoulder[1]-elbow[1],.01,humerus-.004);
      l.elbow=add(l.shoulder,[s*.022,-drop,Math.sqrt(humerus*humerus-drop*drop-.022*.022)]);
      l.hand=add(l.elbow,[0,.012,Math.sqrt(.268*.268-.012*.012)]);
      if(ball)p.prop='plankBall';
    }else if(k==='plank-shoulder-tap'||k==='plank-reach'){
      const dest=k==='plank-reach'?add(l.shoulder,[s*.065,.025,.514]):loc(-s*.14,.42,.071);
      pull(hand,dest,pulse,[s*.28,.04,-1]);
    }else if(k==='renegade-row'){
      const db=add(hand,[0,.082,0]);pull(db,loc(s*.224,.13,.172),pulse,[s*.24,.2,-1]);
      grip('dumbbells',[0,0,1]);
    }else if(k==='inchworm-walkout'){
      const reach=between(-.17,.52,t)+s*.046*sin(t*pi*2);
      armTo(l,[s*.192,.052,reach],[s*.26,-1,-.23]);
    }else armTo(l,hand,[s*(is('close-grip')?.22:1),.24,-1]);
    if(bench)p.prop=is('incline')?'handBench':'footBench';
    return;
  }
  if(kind==='standingPress'||kind==='chestFly'){
    const cable=is('cable'),fly=kind==='chestFly';
    if(is('split')||is('single-arm'))legTo(l,[s*.145,.08,s*.158],[s*.10,0,1]);
    if(!active)return;
    if(fly){
      const a=1.44-1.27*t,up=is('low-to-high')?-.77+1.19*t:0;
      armFK(l,[s*sin(a),up,cos(a)],[s*sin(a-.54),up+.09,cos(a-.54)]);
    }else pull(loc(s*.247,.309,.132),loc(s*.174,.361,.541),t,[s*.71,-.39,-.26]);
    grip(cable?'cables':'bands',[0,1,0]);p.anchor=[s*(fly?.90:.61),is('low-to-high')?.14:1.23,-.30];return;
  }
  if(kind==='hang'||kind==='dip'){
    if(kind==='hang'){
      const neutral=is('neutral'),gripX=neutral?.18:is('chin')?.19:.295;
      const y=is('scapular')?1.83:1.828;
      armTo(l,[s*gripX,y,neutral?.095:.035],[s*.48,-.44,-.38]);
      grip('hanging',neutral?[0,0,1]:[1,0,0]);p.prop=neutral?'neutralBar':'pullupRack';
      l.palm=mm(translate(l.hand),mm(rx(pi-.15),aroundY((is('chin')?pi:neutral?s*pi/2:0))));
    }else{
      const forearm=is('captain');p.prop=forearm?'captain':'dipStand';
      if(forearm){armTo(l,[s*.242,1.037,.209],[s*.35,-1,-.55]);}
      else armTo(l,[s*.236,.815,.06],[s*.22,.55,-1]);
      grip('stationHandle',[0,0,1]);
    }
    if(is('knee-raise'))legFK(l,[s*.05,-cos(1.32*t),sin(1.32*t)],[0,-.98,-.085],.22);
    else if(is('assisted'))legFK(l,[s*.05,-.83,.553],[0,-.22,-.975],1.28);
    else legFK(l,[s*.045,-1,.06],[0,-.96,-.24],.25);
    return;
  }
  if(kind==='suspendedRow'){
    const bent=is('bent-knee'),straps=is('suspension');
    legTo(l,[s*.133,.08,bent?.44:.69],[s*.10,.6,.9]);
    const target=[s*(straps?.18:.26),straps?1.12+.09*t:.90,straps?.03:-.264];
    armTo(l,target,[s*.33,-1,-.35]);grip(straps?'straps':'fixedBar');return;
  }
  if(kind==='rowing'&&k!=='renegade-row'){
    const one=is('single-arm')||is('half-kneeling')||k==='bird-dog-row';
    if(k==='bird-dog-row'){
      if(s<0){legTo(l,add(l.hip,[-.045,.017,-.828]),[0,-1,.12],1.48);return;}
      pull([s*.20,.105,.483],loc(s*.228,.105,.19),t);
      grip('dumbbells',[0,0,1]);return;
    }
    if(one&&s<0){armTo(l,loc(s*.141,-.09,.15),[s*.32,-.3,-1]);return;}
    const prone=mode==='chestBench',hinged=mode==='hinge',wide=is('wide-grip'),land=is('landmine');
    const single=is('single-arm');
    const near=loc(s*(land&&!single?.052:wide?.33:.208),wide?.264:.146,.173);
    const far=prone||hinged?add(l.shoulder,[s*(wide?.11:.035),-.525,.032]):loc(s*(wide?.32:.168),.287,.506);
    pull(far,near,t,[s*(wide?.83:.21),prone?.37:-.25,-1]);
    if(land)grip('landmine');else if(is('band'))grip('bands',[0,1,0]);
    else if(is('cable'))grip(wide?'cableBar':'cables',[0,1,0]);
    else if(is('barbell')||k==='seal-row')grip('barbell');
    else grip('dumbbells',is('underhand')?[1,0,0]:[0,0,1]);
    if(is('underhand'))l.palm=mm(translate(l.hand),aroundY(pi));
    p.bench=prone;p.anchor=[0,mode==='seated'?.59:.91,.96];
    if(mode==='seated')legTo(l,[s*.16,.15,.638],[s*.09,0,1]);
    return;
  }
  if(kind==='verticalPull'){
    const one=is('single-arm');if(one&&s<0)return;
    const width=is('neutral')?.135:is('underhand')?.175:.224;
    pull(loc(s*width,.951,.074),loc(s*width,.299,.165),t,[s*.52,-.53,-.20]);
    grip(is('band')?'bands':one?'cables':'cableBar',is('neutral')?[0,0,1]:[1,0,0]);
    p.anchor=[0,mode==='seated'?1.94:1.63,.17];p.prop=mode==='seated'?'latSeat':'mat';
    if(is('underhand'))l.palm=mm(translate(l.hand),aroundY(pi));return;
  }
  if(kind==='pullover'){
    const machine=is('machine'),a=machine?2.69-2.05*t:1.27*(1-t);
    if(machine)armFK(l,[s*.08,-cos(a),sin(a)],[s*-.24,-cos(a+.93),sin(a+.93)]);
    else armFK(l,[-s*.20,cos(a),-sin(a)],[-s*.32,cos(a+.14),-sin(a+.14)]);
    grip(machine?'machineLever':'centerDumbbell');p.bench=!machine;return;
  }
  if(kind==='shrug'){
    l.shoulder=add(l.shoulder,[0,.085*t,-.018*t]);
    armFK(l,[s*.115,-1,0],[s*.06,-1,.085]);grip('dumbbells',[0,0,1]);return;
  }
  if(kind==='curlVariant'){
    const preacher=is('preacher'),crossbody=is('cross-body'),high=is('high-cable'),drag=is('drag-curl'),towel=is('towel'),behind=is('behind-body');
    if((is('single-arm')||behind)&&s<0)return;
    const q=is('alternating')?pulse:t,sw=towel?.96+.045*q:.12+2.04*q;
    if(high){
      armFK(l,[s,.09,.10],[s*cos(1.78*q),sin(1.78*q),.17]);
    }else armFK(l,[drag?s*.04:s*.11,-1,preacher?.78:behind?-.44:drag?-.48*t:mode==='chestBench'?.02:.07],
      [crossbody?-s*.85*t:s*.055,-cos(sw),sin(sw)]);
    const axis=(is('hammer')||crossbody)?[0,0,1]:is('zottman')?[cos(pi*clamp((cycle-.45)*12,0,1)),0,sin(pi*clamp((cycle-.45)*12,0,1))]:[1,0,0];
    const gear=towel?'towelCurl':is('machine')?'machineLever':is('rope')?'rope':is('cable')?(k==='cable-reverse-curl'||preacher?'cableBar':'cables'):is('ez-bar')?'ezBar':is('barbell')||drag?'barbell':is('kettlebell')?'kettlebells':'dumbbells';
    grip(gear,axis);p.anchor=[high?s*.91:0,high?1.48:.11,behind?-.51:.78];
    p.prop=preacher?'preacherPad':p.prop;p.bench=mode==='chestBench'||mode==='recline';
    if(is('reverse')||is('zottman'))l.palm=mm(translate(l.hand),mm(rx(-sw),aroundY(is('reverse')?pi:pi*clamp((cycle-.45)*12,0,1))));
    return;
  }
  if(kind==='elbowExt'){
    const lying=mode==='bench',over=is('overhead'),kick=is('kickback'),crossbody=is('cross-body');
    const one=is('single-arm')||crossbody||kick&&is('cable');
    if(one&&s<0){if(kick)armTo(l,loc(-.135,-.08,.18),[-.4,-.2,-1]);return;}
    if(lying){
      const a=-1.15+1.22*t;
      armFK(l,[s*-.20,.985,-.133],[s*-.12,cos(a),sin(a)]);p.bench=!is('floor');
      if(is('floor'))legTo(l,[s*.162,.08,.644],[s*.06,1,0]);
    }else if(over){
      const a=-1.29+2.68*t;
      armFK(l,[s*(one?.08:-.31),.97,-.10],[-s*(one?.03:.31),sin(a),-cos(a)]);
    }else if(kick){
      const a=1.41*(1-t)+.06;
      armFK(l,[s*.065,-.14,-.986],[0,-sin(a),-cos(a)]);
    }else{
      const a=1.68-1.52*t;
      armFK(l,[s*.06,-1,.073],[crossbody?-s*.77*(1-t):s*.12*t,-cos(a),sin(a)]);
    }
    const gear=is('band')?'bands':is('rope')?'rope':is('cable')||is('pushdown')?(is('reverse')?'cableBar':'cables'):is('ez-bar')?'ezBar':over&&!one?'centerDumbbell':'dumbbells';
    grip(gear,lying||kick?[0,0,1]:[1,0,0]);p.anchor=[crossbody?-.46:0,over?.15:kick?.14:1.88,over?-.61:.82];
    if(is('reverse'))l.palm=mm(translate(l.hand),aroundY(pi));return;
  }
  if(kind==='overhead'){
    const land=is('landmine'),bar=is('barbell'),one=is('single-arm')||is('kettlebell')||land;
    if(one&&s<0)return;
    const start=loc(s*.237,.399,.149),end=land?loc(s*.20,.792,.387):loc(s*(bar?.261:.19),.958,.044);
    pull(start,end,t,[s*.87,-.69,.05]);
    grip(land?'landmine':bar?'barbell':is('kettlebell')?'kettlebells':is('machine')?'machineLever':is('band')?'bands':'dumbbells');
    p.anchor=[s*.13,.036,0];return;
  }
  if(kind==='deltoid'){
    const reverse=is('reverse')||is('pull-apart'),front=is('front'),prone=is('prone'),plate=is('plate'),one=is('leaning')||is('cable-lateral');
    if(one&&s<0){if(is('leaning'))armTo(l,[-.48,1.22,.04],[-.35,-1,.01]);return;}
    if(reverse){
      let a=.13+1.27*t;
      if(mode==='chestBench')armFK(l,[s*sin(a),-cos(a),.04],[s*sin(a+.19),-cos(a+.19),.09]);
      else armFK(l,[s*sin(a),-.10,cos(a)],[s*sin(a-.19),-.08,cos(a-.19)]);
    }else if(prone){
      const w=is('prone-w'),a=.13+1.03*t;
      armFK(l,[s*(w?.81:.58)*sin(a),-cos(a),.79*sin(a)],[s*(w?-.34:.53),w?-.03-.49*cos(a):-.75*cos(a),.78*sin(a)]);
    }else{
      const q=is('alternating')?pulse:t,a=.12+1.40*q,scap=is('scaption'),x=front?.05:scap?.71:.99,z=front?.99:scap?.71:.12;
      armFK(l,[s*x*sin(a),-cos(a),z*sin(a)],[s*(plate?-.37:x*sin(a)),-cos(a+.06),z*sin(a)+.10]);
    }
    if(!prone)grip(is('pec-deck')||is('machine')?'machineLever':is('band')?(is('pull-apart')?'spanBand':'bands'):is('cable')?'cables':plate?'plate':'dumbbells',front?[1,0,0]:[0,0,1]);
    p.bench=prone||mode==='chestBench';p.prop=is('leaning')?'support':p.prop;
    p.anchor=[reverse?-s*.69:s*(is('lateral')?-.38:.09),reverse?1.32:.057,is('band-lateral')?0:reverse?.42:.272];return;
  }
  if(kind==='rotation'){
    const side=is('side-lying'),right=side?s<0:s>0;
    if(!right){if(side)armFK(l,[.04,.015,-1],[.83,.18,-.46]);return;}
    if(side)armFK(l,[.055,-.08,1],[cos(1.28*t),sin(1.28*t),-.03]);
    else armFK(l,[s*.08,-1,.07],[s*sin(1.38*t-.32),-.04,cos(1.38*t-.32)]);
    grip(side?'dumbbells':'bands',side?[0,0,1]:[0,1,0]);p.anchor=[-.62,.96,.30];return;
  }
}
`;

