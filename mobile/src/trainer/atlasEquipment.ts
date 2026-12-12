export const atlasEquipment = String.raw`
function paddedCylinder(center,axis,length,radius){
  const n=mul(unit(axis),length/2);rod(sub(center,n),add(center,n),radius,rubber);
}
function kbAt(handle,size=1){
  const r=.09*size;
  rod(add(handle,[-r*.69,0,0]),add(handle,[r*.69,0,0]),.014*size,steel);
  for(const s of [-1,1])rod(add(handle,[s*r*.69,0,0]),add(handle,[s*r*.85,-r*.97,0]),.015*size,steel);
  oval(add(handle,[0,-r*1.54,0]),[r,r*.92,r*.91],rubber);
}
function cableFrame(anchor,hand,band){
  if(band){
    box([anchor[0],Math.max(.14,anchor[1]/2),anchor[2]],[.026,Math.max(.14,anchor[1]/2),.033],steel);
    rod(anchor,hand,.008,lime);
  }else{
    const mastX=anchor[0]+(anchor[0]<0?-.18:.18);
    weightTower(mastX,anchor[2]+.137,Math.max(1.39,anchor[1]+.056),.15);
    rod([mastX,anchor[1],anchor[2]+.135],anchor,.022,steel);pulley(anchor,hand);
  }
}
function slantedPad(a,b,width,thickness){
  const mid=mix(a,b,.5);put(cube,mm(bone(mid,b),scale(width,len(sub(a,b))/2,thickness)),rubber);
}
function atlasEquipment(p){
  const {kind,variant:k,mode,prop,t,limbs}=p,is=word=>k.includes(word);
  const hands=limbs.map(l=>l.gripOffset?add(l.hand,l.gripOffset):l.hand);
  const mid=mix(hands[0],hands[1],.5);
  const mat=mode==='prone'||mode==='quad'||mode==='supine'||mode==='side'||mode==='kneel'||mode==='halfKneel'||mode==='bridge';
  if(mat||prop==='mat')floorMat(0);
  if(p.bench&&mode==='chestBench'){
    const a=pt(p.root,[0,-.17,.146]),b=pt(p.root,[0,.49,.145]);
    slantedPad(a,b,.145,.035);
    for(const point of [a,b]){rod([0,.045,point[2]],point,.028,steel);box([0,.027,point[2]],[.235,.027,.051],steel);}
  }else if(p.bench&&mode==='recline'){
    seatAt(0,.45,.10);const a=pt(p.root,[0,-.018,-.122]),b=pt(p.root,[0,.52,-.122]);
    slantedPad(a,b,.161,.037);rod([0,.041,b[2]],b,.026,steel);
  }else if(p.bench){
    guideBench({...p,variant:is('decline')?'declineBar':'atlas'});
  }
  if(mode==='seated'&&!['seated-butterfly-stretch','seated-band-leg-curl'].includes(k)&&prop!=='latSeat')uprightSeat(!['row','wrist','curlVariant'].includes(kind)&&!is('row')&&!is('preacher'));
  if(k==='seated-band-leg-curl')uprightSeat(false);
  if(p.rack&&!p.smith&&!is('decline'))rack(1.21,-.64,.46);
  if(p.smith){
    const bar=mid;for(const s of [-1,1]){
      rod([s*.63,.06,bar[2]],[s*.63,1.75,bar[2]],.017,steel);
      rod([s*.65,bar[1]-.065,bar[2]],[s*.65,bar[1]+.065,bar[2]],.031,rubber);
      box([s*.66,.033,bar[2]],[.068,.032,.32],steel);
    }
    rod([-.65,1.74,bar[2]],[.65,1.74,bar[2]],.024,steel);
  }
  if(p.gear==='dumbbells'||p.gear==='kettlebells'||p.gear==='leverBell'){
    limbs.forEach((l,i)=>{if(!p.hands[i])return;
      const dir=l.gripAxis||[1,0,0];
      if(p.gear==='kettlebells')kbAt(hands[i],.69);
      else if(p.gear==='leverBell'){
        const n=unit(dir);rod(sub(hands[i],mul(n,.10)),add(hands[i],mul(n,.16)),.012,steel);
        paddedCylinder(add(hands[i],mul(n,.14)),n,.038,.045);
      }else dumbbell(hands[i],dir);
    });
  }
  if(p.gear==='barbell'||p.gear==='smallBar')barbell(mid,p.gear==='smallBar'?.38:kind==='bench'?.746:.60);
  if(p.gear==='ezBar'){
    const path=[[-.51,0,0],[-.23,0,0],[-.14,.017,.032],[0,.013,.01],[.14,.017,.032],[.23,0,0],[.51,0,0]].map(v=>add(mid,v));
    for(let i=0;i<path.length-1;i++)rod(path[i],path[i+1],.015,steel);
    for(const s of [-1,1])paddedCylinder(add(mid,[s*.45,0,0]),[1,0,0],.043,.089);
  }
  if(p.gear==='goblet')kbAt(mid,1);
  if(p.gear==='centerDumbbell')dumbbell(mid,[0,1,0]);
  if(p.gear==='plate')paddedCylinder(mid,[0,0,1],.038,.148);
  if(p.gear==='medicineBall')oval(mid,[.128,.128,.128],[.39,.55,.33]);
  if(p.gear==='hipBar'||p.gear==='hipDumbbell'){
    const grip=pt(p.root,[0,.032,.143]);if(p.gear==='hipBar')barbell(grip,.671);else dumbbell(grip,[1,0,0]);
  }
  if(p.gear==='landmine'){
    const at=p.hands[0]&&p.hands[1]?mid:hands[p.hands[0]?0:1],end=[0,.082,1.06];
    rod(end,at,.018,steel);const axis=unit(sub(at,end));
    paddedCylinder(add(at,mul(axis,.073)),axis,.048,.138);
    box(end,[.094,.07,.132],rubber);
  }
  if(p.gear==='trap'){
    const y=mid[1],z=mid[2],w=Math.abs(hands[1][0]-hands[0][0])/2;
    const points=[[-w,y,z-.13],[-w*.56,y,z-.247],[w*.56,y,z-.247],[w,y,z-.13],[w,y,z+.13],[w*.56,y,z+.247],[-w*.56,y,z+.247],[-w,y,z+.13]];
    points.forEach((a,i)=>rod(a,points[(i+1)%points.length],.015,steel));
    for(const s of [-1,1]){
      rod([s*w,y,z],[s*(w+.26),y,z],.018,steel);
      paddedCylinder([s*(w+.19),y,z],[1,0,0],.051,.155);
    }
  }
  if(['cables','bands','rope','cableBar','sideCable'].includes(p.gear)){
    const dual=p.gear==='cables'||p.gear==='bands',band=p.gear==='bands';
    const anchor=p.anchor||[0,1.1,.77],held=p.hands.filter(Boolean).length;
    if(dual){
      limbs.forEach((l,i)=>{if(!p.hands[i])return;
        const s=i*2-1;
        let x=held===1?anchor[0]:s*Math.abs(anchor[0]||.118);
        if(k==='cable-reverse-fly')x=-s*.69;
        const a=[x,anchor[1],anchor[2]];
        if(band&&Math.abs(a[2])<.08&&a[1]<.10)rod(a,hands[i],.008,lime);
        else cableFrame(a,hands[i],band);
        paddedCylinder(hands[i],l.gripAxis||[0,1,0],.085,.014);
      });
    }else{
      const handle=held===1?hands[p.hands[0]?0:1]:mid;
      const end=p.gear==='rope'?add(handle,mul(unit(sub(anchor,handle)),.155)):handle;
      cableFrame(anchor,end,false);
      if(p.gear==='rope')ropeHandle(end,hands.filter((_,i)=>p.hands[i]));
      else if(p.gear==='cableBar')barHandle(hands,true);
      else paddedCylinder(mid,[0,1,0],.117,.02);
    }
  }
  if(p.gear==='spanBand')rod(hands[0],hands[1],.009,lime);
  if(p.gear==='straps'){
    const top=[0,1.84,-.14];rack(top[1],top[2],.49);
    for(const h of hands){rod(top,h,.010,[.56,.66,.34]);paddedCylinder(h,[0,0,1],.124,.017);}
  }
  if(p.gear==='fixedBar'){rack(.90,-.264,.48);barHandle(hands,true);}
  if(p.gear==='machineLever'){
    const rear=kind==='overhead'||kind==='deltoid'&&!is('reverse'),z=rear?-.36:.51;
    weightTower(0,z+(rear?-.12:.12),1.33,t);
    limbs.forEach((l,i)=>{if(p.hands[i])trackedLever([(i*2-1)*.34,kind==='overhead'?1.24:.84,z],l.hand)});
  }
  if(p.gear==='towelCurl'){
    const midfoot=[0,.026,.06];for(const h of hands)rod(midfoot,h,.019,[.64,.68,.58]);
  }
  if(p.gear==='pinchPlate')paddedCylinder(add(hands[1],[0,-.079,0]),[1,0,0],.027,.105);
  if(p.gear==='gripper'||p.gear==='rolledTowel'||p.gear==='fingerBand'){
    const h=hands[1],size=.041;
    if(p.gear==='gripper'){
      const top=add(h,[0,.045,.024]);oval(top,[.016,.016,.012],steel);
      for(const s of [-1,1])rod(top,add(h,[s*(.029-.019*t),-.034,.025]),.009,rubber);
    }else if(p.gear==='rolledTowel'){
      oval(h,[.042-.011*t,.047,.051-.009*t],[.71,.70,.54]);
    }else{
      const n=9,r=size*(.63+.31*t);
      for(let j=0;j<n;j++){
        const a=2*pi*j/n,b=2*pi*(j+1)/n;
        rod(add(h,[r*cos(a),r*sin(a),.042]),add(h,[r*cos(b),r*sin(b),.042]),.004,lime);
      }
    }
  }
  if(prop==='handBench'||prop==='footBench'||prop==='rearBench'){
    const foot=prop!=='handBench';seatAt(0,foot&&prop==='rearBench'?.304:.35,foot?(prop==='rearBench'?-.394:-.697):.406,.36,.128);
  }
  if(prop==='squatBox')seatAt(0,.474,-.211,.195,.158);
  if(prop==='bellRiser')seatAt(0,.14,.322,.171,.136);
  if(prop==='wedges')for(const s of [-1,1])padAt([s*.17,.026,-.035],[.085,.026,.089],.22);
  if(prop==='hack'){
    const a=pt(p.root,[0,-.16,-.139]),b=pt(p.root,[0,.53,-.139]);
    slantedPad(a,b,.19,.046);
    for(const s of [-1,1]){
      rod([s*.30,.07,-.48],[s*.30,1.66,.06],.027,steel);
      paddedCylinder(pt(p.root,[s*.135,.467,-.011]),[0,0,1],.14,.046);
    }
  }
  if(prop==='backWall'){box([0,.83,-.368],[.46,.83,.022],[.22,.29,.27]);}
  if(prop==='facingWall'||prop==='wall')wallPanel(prop==='wall'?.598:.412,prop==='wall'?1.18:1.45);
  if(prop==='support'||prop==='standingHip'||prop==='standingCurl'){
    const x=prop==='support'?-.395:0;
    for(const s of [-1,1])rod([x+s*.22,.035,.407],[x+s*.22,1.17,.407],.025,steel);
    rod([x-.249,1.17,.407],[x+.249,1.17,.407],.022,rubber);
  }
  if(prop==='standingHip'||prop==='standingCurl'){
    const ankle=limbs[1].ankle,anchor=prop==='standingCurl'?[.139,.12,.44]:is('abduction')?[-.49,.11,.0]:[.13,.11,.54];
    cableFrame(anchor,ankle,is('band'));paddedCylinder(ankle,[0,1,0],.044,.047);
  }
  if(prop==='step'||prop==='lateralStep'||prop==='calfStep'){
    const lateral=prop==='lateralStep',calf=prop==='calfStep',center=[lateral?.201:0,calf?.06:.106,lateral?.10:calf?.145:.30];
    box(center,[lateral?.224:.291,center[1],calf?.132:.194],rubber);
  }
  if(prop==='legSled'){
    const foot=limbs[1].ankle;
    seatAt(0,.401,.012);padAt([0,.64,-.156],[.21,.27,.037],-.62);
    padAt(add(foot,[-foot[0],.004,.137]),[.28,.19,.029],-.67);
    for(const s of [-1,1])rod([s*.32,.15,-.10],[s*.32,1.28,1.01],.030,steel);
  }
  if(prop==='legRoller'||prop==='ankleBand'){
    const thigh=limbs[1],shin=mix(thigh.knee,thigh.ankle,.82);
    if(prop==='legRoller'){
      const normal=unit(cross([1,0,0],sub(thigh.ankle,thigh.knee))), pad=add(shin,mul(normal,is('curl')?.05:-.05));
      paddedCylinder(pad,[1,0,0],.41,.049);const pivot=[.275,thigh.knee[1],thigh.knee[2]];
      rod(pivot,[.275,pad[1],pad[2]],.023,steel);weightTower(.47,-.13,.94,t);
    }else for(const l of limbs)cableFrame([l.ankle[0],.083,is('prone')?-1.05:.98],l.ankle,true);
  }
  if(prop==='thrustBench')seatAt(0,.384,-.287,.38,.153);
  if(prop==='heelBall'||prop==='backBall'||prop==='deadBugBall'||prop==='plankBall'){
    const center=prop==='heelBall'?[0,.17,limbs[0].ankle[2]+.042]:prop==='backBall'?[0,.265,-.134]:prop==='deadBugBall'?[0,.427,.009]:[0,.19,.469];
    const r=prop==='heelBall'?.177:prop==='backBall'?.282:prop==='deadBugBall'?.151:.194;
    oval(center,[r,r,r],[.32,.48,.46]);
  }
  if(prop==='sliders')for(const l of limbs)oval(add(l.ankle,[0,-.07,.027]),[.084,.015,.117],[.49,.59,.47]);
  if(p.miniBand){
    const a=mix(limbs[0].hip,limbs[0].knee,.78),b=mix(limbs[1].hip,limbs[1].knee,.78);
    for(const z of [-.045,.051])rod(add(a,[0,0,z]),add(b,[0,0,z]),.013,lime);
  }
  if(prop==='goodMorningBand'){
    const top=pt(p.root,[0,.437,-.073]);for(const l of limbs)rod(add(l.ankle,[0,-.069,.034]),top,.010,lime);
  }
  if(prop==='backExtension'){
    const hip=[0,.743,.15];padAt(hip,[.204,.054,.127],.63);
    rod([0,.045,.02],hip,.034,steel);box([0,.031,-.10],[.271,.031,.533],steel);
    paddedCylinder([0,.192,-.35],[1,0,0],.37,.060);
  }
  if(prop==='abductor'||prop==='seatedCalf'||prop==='standingCalf'){
    if(prop==='abductor'||prop==='seatedCalf'){
      for(const l of limbs){const pad=add(l.knee,prop==='abductor'?[Math.sign(l.knee[0])*.071,.012,0]:[0,.079,-.056]);
        oval(pad,[.069,.046,.075],rubber);rod([pad[0],.16,-.02],pad,.023,steel);}
    }else for(const l of limbs)paddedCylinder(add(l.shoulder,[0,.065,.007]),[0,0,1],.183,.047);
    weightTower(.42,-.27,1.34,t);
  }
  if(prop==='footBand'){
    for(let i=0;i<2;i++)rod(hands[i],add(limbs[i].ankle,[0,-.011,.118]),.010,lime);
  }
  if(prop==='latSeat'){
    uprightSeat(false);paddedCylinder([0,.636,.22],[1,0,0],.37,.044);rod([0,.13,.29],[0,.632,.29],.019,steel);
  }
  if(prop==='preacherPad'){
    const center=add(mix(mix(limbs[0].shoulder,limbs[0].elbow,.58),mix(limbs[1].shoulder,limbs[1].elbow,.58),.5),[0,-.046,-.021]);
    padAt(center,[.259,.035,.147],.84);rod([0,.08,.14],center,.026,steel);
  }
  if(prop==='pullupRack'||prop==='neutralBar'){
    rack(1.83,.035,.55);
    if(prop==='neutralBar')for(const s of [-1,1])rod([s*.18,1.83,-.14],[s*.18,1.83,.247],.020,steel);
    if(is('assisted')){
      weightTower(0,-.41,1.80,t);
      const knees=limbs.map(l=>l.knee);
      box(add(mix(knees[0],knees[1],.5),[0,-.069,0]),[.208,.038,.124],rubber);
    }
  }
  if(prop==='captain'||prop==='dipStand'){
    for(let i=0;i<2;i++){
      const l=limbs[i],s=i*2-1;rod([s*.242,.047,-.113],[s*.242,1.024,-.113],.029,steel);
      rod([s*.242,l.hand[1],-.11],l.hand,.023,steel);
      if(prop==='captain')padAt(add(l.elbow,[0,-.043,.063]),[.073,.033,.12],0);
    }
    if(is('assisted')){weightTower(0,-.39,1.32,t);box(add(mix(limbs[0].knee,limbs[1].knee,.5),[0,-.061,0]),[.19,.038,.12],rubber);}
  }
  if(prop==='strap'){
    const toe=add(limbs[1].ankle,[0,.007,.082]);for(const hand of hands)rod(hand,toe,.009,[.52,.65,.46]);
  }
  if(prop==='doorway'){
    for(const l of limbs){const h=l.hand;box([h[0],.87,h[2]+.027],[.032,.87,.03],steel);}
    box([0,1.72,.065],[.57,.029,.043],steel);
  }
  if(prop==='treadmill'){
    padAt([0,.107,.02],[.31,.043,.77],-.065);
    for(const s of [-1,1])padAt([s*.323,.117,.02],[.018,.043,.77],-.065);
    for(const s of [-1,1])rod([s*.303,.04,.583],[s*.303,1.03,.45],.023,steel);
    padAt([0,1.035,.451],[.295,.058,.075],.24);
  }
  if(prop==='pushSled'||prop==='dragSled'){
    const z=prop==='pushSled'?.75:.98;
    for(const s of [-1,1]){
      box([s*.215,.041,z],[.03,.04,.207],steel);rod([s*.215,.082,z],[s*.215,1.16,.64],.025,steel);
      if(prop==='dragSled')rod(hands[(s+1)/2],[s*.186,.12,z-.15],.011,rubber);
    }
    box([0,.082,z],[.249,.032,.195],steel);
    for(let i=0;i<3;i++)paddedCylinder([0,.134+.048*i,z],[0,1,0],.042,.147);
    rod([0,.13,z],[0,.324,z],.015,steel);
  }
  if(['bike','recBike','elliptical','erg'].includes(prop))cardioStation(p);
}
function cardioStation(p){
  const {prop,limbs,cycle}=p,feet=limbs.map(l=>add(l.ankle,[0,-.064,.045]));
  if(prop==='bike'||prop==='recBike'){
    const rec=prop==='recBike',hub=rec?[0,.32,.471]:[0,.241,.096];
    seatAt(0,p.origin[1]-.089,p.origin[2],rec?.173:.102,rec?.15:.121);
    if(rec)padAt([0,.596,-.144],[.169,.233,.034],-.48);
    rod([0,.056,-.24],hub,.046,steel);rod([0,.052,.57],hub,.046,steel);
    paddedCylinder(hub,[1,0,0],.136,.152);
    for(let i=0;i<2;i++){
      const f=feet[i],s=i*2-1;rod([s*.105,hub[1],hub[2]],f,.015,steel);box(f,[.067,.013,.064],rubber);
    }
  }else if(prop==='elliptical'){
    for(let i=0;i<2;i++){
      const f=feet[i],h=limbs[i].hand;
      box(f,[.072,.017,.152],rubber);rod([f[0],.067,-.217],f,.025,steel);
      rod(f,h,.022,steel);
    }
    paddedCylinder([0,.24,.515],[1,0,0],.25,.209);
  }else{
    box([0,.146,.017],[.040,.035,.69],steel);
    seatAt(0,p.origin[1]-.095,p.origin[2],.151,.13);
    paddedCylinder([0,.30,.79],[1,0,0],.244,.205);
    const hs=limbs.map(l=>l.hand);barHandle(hs);
    rod(mix(hs[0],hs[1],.5),[0,.38,.762],.007,steel);
    for(const f of feet)padAt(f,[.075,.105,.025],-.48);
  }
  if(prop!=='erg'&&prop!=='elliptical')for(const l of limbs){rod([0,.241,.39],l.hand,.023,steel);paddedCylinder(l.hand,[1,0,0],.116,.020);}
}
`;
