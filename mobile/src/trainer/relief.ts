// Bind-space panels of the fitted anatomy suit. One field drives normals, dye and hit tests.
// Coordinates are scaled by 1000 here for legibility. Fibre paths stay fixed during motion.
export const relief = String.raw`
precision highp float;
varying highp vec3 normal,world,rest;

uniform vec3 eye,light;
uniform float fillProgress,closedPalm,pickId,anatomical,tints[21];
float ridge=-100.,region=0.,strand=0.,paint=0.;
float panel(float u,float v,float w,float h){
 vec2 q=abs(vec2(u/w,v/h));
 return (1.-sqrt(length(q*q)))*min(w,h);
}
void layer(float field,float id,float dye,float flow){
 if(field>ridge){ridge=field;region=id;paint=dye;strand=flow;}
}
void main(){
 float x=abs(rest.x)*1000.,y=rest.y*1000.,z=rest.z*1000.;
 if(closedPalm>.5&&x>380.&&y< -72.&&y> -280.)discard;
 float knit=0.,occlusion=1.,definition=1.;
 vec3 base=vec3(110.,112.,118.)/255.;
 if(y>560.){
  // A tapered buzz cut in skull coordinates, with the ears left clear.
  float a=atan(x,z);
  float line=709.+4.*sin(a*4.1)-8.*smoothstep(.44,.81,a)
     -37.*smoothstep(.80,1.01,a)+13.*smoothstep(1.05,1.34,a)
     -76.*smoothstep(1.69,2.45,a)-7.*smoothstep(2.45,3.1,a);
  line-=10.*exp(-pow((abs(a-1.12)*13.),2.));
  vec3 cell=floor(rest*vec3(965.,720.,980.));
  float grain=2.*fract(sin(dot(cell,vec3(12.9898,78.233,37.719)))*4375.5453)-1.;
  grain+=.47*sin(3.21*x+.73*z-.47*y+1.6*sin(.32*z+.26*x));
  float growth=y-line+grain*.65;
  float fade=smoothstep(-1.8,1.8,growth)*(.63+.37*smoothstep(-2.,19.,growth));
  float pile=.178+.045*smoothstep(707.,774.,y)+.016*grain;
  base=mix(base,vec3(pile*.955,pile,pile*1.035),fade);
  // Gently darken only the crease, leaving the eyelids free of specular lines.
  float lid=abs(x-30.);
  float brow=669.-.014*lid*lid;
  occlusion-=smoothstep(74.,86.,z)*(.13*exp(-pow(abs(y-656.)*.082,2.))+.10*exp(-abs(y-brow)*.47))*(1.-smoothstep(10.,21.,lid));
  float lip=y-599.+.047*x+.46*sin(x*.23)-4.3*exp(-pow(abs(x-27.)/15.,2.));
  occlusion-=.62*exp(-abs(lip)*.69)*smoothstep(84.,98.,z)*(1.-smoothstep(23.,30.,x));
  occlusion-=.09*exp(-abs(y-565.)*.08);
 }else if(x>214.&&y>-260.||x>max(131.,171.-.49*(y-347.))&&y>315.&&y<507.&&abs(z)<(x-111.)*1.16){
  float angle=atan(x-(y>167.?333.-.533*(y-167.):333.-.446*(y-167.)),z-(y>167.?6.:12.-.138*(y-167.)));
  float u=angle*51.;
  if(y>311.){
   float d=x-202.+.44*(y-405.);
   float head=y-408.+.28*d+.0012*d*d;
   float f=(u-66.+.14*head)*(1.-.003*head);
   layer(min(panel(d,head,84.,89.),(y-316.)*.65-.27*abs(u-65.)),z>26.?3.:z< -29.?5.:4.,z>26.?tints[3]:z< -29.?tints[5]:tints[4],f);
  }
  if(y>160.){
   float a=y-262.;
   layer(panel(u+62.-a*.19,a+4.,31.,98.),10.,tints[10],u-.22*a);
   layer(panel(u+112.-a*.15,a+6.,24.,97.),11.,tints[11],u-.16*a);
   layer(panel(u-1.+a*.15,a,max(12.,47.-.00165*a*a),110.),10.,tints[10],u+.14*a);
   layer(panel(u-53.+a*.32,a+32.,16.,68.),10.,tints[10],u+.34*a);
   layer(panel(u-87.-a*.18,a+4.,29.,98.),11.,tints[11],u-.22*a);
   layer(panel(160.-abs(u),a-4.,48.,98.),11.,tints[11],u+.23*a);
  }else if(y>-63.){
   float f=y-58.;
   float r=u-.27*f;
   layer(panel(r+81.,f+7.,23.,103.),12.,tints[12],r+.19*f);
   layer(panel(r+126.,f,24.,98.),12.,tints[12],r+.31*f);
   layer(panel(r+20.,f+5.,35.,106.),12.,tints[12],r);
   layer(panel(r-39.,f-6.,26.,108.),12.,tints[12],r-.11*f);
   layer(panel(r-90.,f+6.,25.,99.),12.,tints[12],r);
   layer(panel(160.-abs(u),f,37.,105.),12.,tints[12],u+.22*f);
  }else{knit=.11+.31*smoothstep(-84.,-70.,y);}
 }else if(y>23.){
  if(y>435.&&z>0.){
   float cord=x-.36*(y-448.);
   layer(panel(cord-8.,y-503.,10.,55.),19.,tints[19],cord);
   layer(panel(cord-28.,y-504.,10.,55.),19.,tints[19],cord);
  }
  if(y>442.&&z<30.){
   layer(panel(x-111.,y-480.+.33*(x-109.),66.,31.),6.,tints[6],y+.55*x);
  }
  if(z>0.){
   float collar=y-.12*x+.0011*(x-52.)*(x-52.);
   layer(panel(x-95.,collar-448.,78.,5.),0.,0.,collar);
   float h=y-375.+.049*(x-72.);
   float pec=(1.-length(vec2((x-91.-.055*h)/87.,h/(77.-.0012*min(x*x,28000.)))))*70.;
   pec=max(pec,panel(x-71.,h+.5,68.,75.));
   pec=min(pec,147.-.82*(y-404.)-x);
   pec=min(pec,(y-297.-.0061*(x-72.)*(x-72.))*.94);
   if(x>89.&&y>354.)layer(panel(x-169.+.7*(y-404.),y-409.,26.,53.),3.,tints[3],x+.72*y);
   float f=(h+.0027*(x-72.)*(x-72.))*(1.+.0037*x);
   layer(min(pec,(z-25.)*.6),y>411.?2.:1.,mix(tints[1],tints[2],smoothstep(408.,414.,y)),f);
   float a=x+.00018*(y-196.)*(y-196.);
   float row=y+.11*x+.00115*x*x;
   layer(panel(a-42.,row-296.,37.,15.),13.,tints[13],a+.23*y);
   layer(panel(a-42.,row-248.,37.,31.),13.,tints[13],a-.15*y);
   layer(panel(a-39.,y+.06*x-175.,35.,31.),13.,tints[13],a-.08*y);
   layer(panel(a-37.,y-.08*x-83.,32.,58.),13.,tints[13],a-.12*y);
   occlusion-=.55*exp(-.047*x*x-.026*(y-138.)*(y-138.));
   float hip=y-12.-.0046*x*x;
   layer(panel(x-85.,hip,67.,5.),0.,0.,hip);
   float flank=x-.00087*(y-178.)*(y-178.);
   layer(panel(flank-108.,y-.46*(x-102.)-127.,31.,74.),14.,tints[14],flank+.47*y);
   float rib=y-.65*(x-105.);
   for(int i=0;i<4;i++){
    float b=float(i);
    layer(min(294.-y,panel(x-100.-b*6.,rib-182.-28.*b,31.,13.)),14.,tints[14],rib);
   }
  }else{
   float edge=13.+.78*(y-240.);
   if(y>497.)layer(panel(x-27.,y-528.,24.,31.),19.,tints[19],x+.12*y);
   float trap=min(panel(x-48.,y-392.+.0018*x*x,103.,143.),min(x-3.,min((edge-x)*.63,.81*(y-235.)-x)));
   trap=min(trap,50.-.43*(y-485.)-x+56.);layer(trap,6.,tints[6],y-.73*x+.0016*(y-430.)*(y-430.));
   layer(panel(x-126.,y+.29*x-425.,61.,54.),8.,anatomical>1.5?0.:tints[8],y+.32*x);
   float lat=x-80.-.44*(y-238.);
   layer(min(x-36.,panel(lat,y-.32*x-208.,49.,102.)),7.,tints[7],lat-.0014*(y-217.)*(y-217.));
   layer(panel(x-24.-.055*y,y-163.,23.,135.),9.,tints[9],x-.075*y);
   layer(panel(x-107.,y-96.,32.,72.),14.,tints[14],x+.54*y);
  }
 }else if(y>-775.){
  float axis=mix(121.,106.,smoothstep(-485.,-366.,y));
  float a=atan(x-axis,z-mix(-9.,12.,smoothstep(-479.,-363.,y)));
  float u=a*mix(41.,62.,smoothstep(-490.,-365.,y));
  if(y> -438.){
   float h=y+218.;
   float sweep=u-.105*h-.0007*h*h;
   float strap=u-.52*h+11.;
   if(abs(strap)<8.&&y> -336.&&y< -43.){ridge=abs(strap)*(-1.)+8.;region=16.;paint=tints[16];strand=strap;} else {
   layer(panel(sweep,h-27.,36.,172.),16.,tints[16],sweep);
   layer(panel(u-84.+.00105*h*h,h-4.,42.,158.),16.,tints[16],u+.001*h*h);
   layer(panel(u+53.+.23*h,h+52.,32.-.055*clamp(h,-140.,80.),107.),16.,tints[16],u+.27*h);
   layer(panel(u+94.-.35*h,h-41.,42.,127.),20.,tints[20],u-.36*h);
   layer(panel(195.-abs(u+.12*h),h-18.,46.,167.),17.,tints[17],u+.12*h);
   layer(panel(u-140.+.21*h,h+11.,23.,151.),17.,tints[17],u+.21*h);
   layer(panel(u+138.-.1*h,h+30.,18.,134.),17.,tints[17],u-.1*h);
   layer(30.-length(vec2(u,.87*(y+391.))),0.,0.,u); }
  }
  if(y< -398.){
   float h=y+559.;
   layer(panel(u-29.-.10*h,h+31.,21.,146.),18.,tints[18],u-.095*h);
   layer(panel(u-70.+.055*h,h+27.,18.,142.),18.,tints[18],u+.055*h);
   layer(panel(u+27.+.05*h,h+42.,17.,143.),18.,tints[18],u+.12*h);
   layer(panel(u-108.-.07*h,h-18.,21.,115.),18.,tints[18],u-.066*h);
   layer(panel(u+99.+.05*h,h-10.,27.,110.),18.,tints[18],u-.045*h);
  }
 }else{knit=.38;}
 // Keep underlying hip regions selectable through the garment.
 if(x<211.&&y<72.&&y> -139.){
   float arc=12.+.0046*x*x;
   if(z>=-25.){
    float top=min(arc,66.);
    float edge=y-top;
    if(edge<0.){
      float coverage=smoothstep(-110.,-41.,y)*(1.-smoothstep(86.,150.,x));
      knit=.13*coverage;
      float crease=-85.+.0052*min(x*x,29200.);
      definition=smoothstep(0.,23.,crease-y);
      if(definition==0.){region=0.;paint=0.;ridge=-13.;strand=0.;}
      if(abs(edge)<6.&&x<109.){definition=1.;layer(5.-abs(edge),0.,0.,edge);}
    }
   }else if(y<54.){
    float glute=min((1.-length(vec2((x-82.)/81.,(y+32.-.15*(x-92.))/78.)))*76.,-z-30.);
    float edge=-109.+.0062*(x-82.)*(x-82.);
    float join=smoothstep(-9.,9.,y-edge)*smoothstep(25.,54.,-z);
    if(join>.5){
     ridge=glute;strand=y-.45*x;region=15.;paint=tints[15];knit=.09;
    }
    definition*=abs(2.*join-1.);
   }
 }
 if(pickId>=0.){gl_FragColor=vec4((ridge> -5.&&region>0.?region:pickId)/255.,0.,0.,1.);return;}
 vec3 n=normalize(normal),v=normalize(eye-world);
 float compartment=smoothstep(-2.,2.,ridge)*definition;
 float depth=max(ridge,0.);
 float seam=exp(-abs(ridge)*.56)*definition;
 float bump=(1.-exp(-depth*.061))*6.1*definition-.72*seam;
 // In bind space the fabric, hems and side inserts follow the same bones
 // as the athlete, including through deep hip flexion.
 float waist=64.+14.*smoothstep(20.,160.,x)-y;
 float hem=y+175.-28.*smoothstep(90.,190.,x);
 float clothEdge=min(waist,hem);
 float aa=2.;
#ifdef GL_OES_standard_derivatives
 aa=clamp(.65*fwidth(clothEdge),.8,5.);
#endif
 float shorts=(1.-step(210.,x))*smoothstep(-aa,aa,clothEdge);
 float band=1.-smoothstep(24.-aa,24.+aa,waist);
 float trim=abs(z-14.+.15*y)-20.+.065*y;
 float side=smoothstep(129.,155.,x)*(1.-band);
 float fold=sin(.108*y+.054*x+.00045*x*x+.025*z)*smoothstep(72.,155.,waist)*.55;
 float stitch=exp(-abs(hem-9.)*.4)+exp(-abs(waist-24.)*.43);
 bump=mix(bump,1.35*fold+.9*stitch+.8*band,shorts);
 float grain=strand*1.78+.8*sin(.093*strand+.036*y)+.69*sin(.41*strand+.025*z);
 float visibility=1.;
#ifdef GL_OES_standard_derivatives
 visibility=1.-smoothstep(2.,6.,fwidth(grain));
#endif
 float fiber=.5+.5*cos(grain)*visibility;
 float textureFactor=1.-compartment*(.071*fiber+.024*sin(.55*strand+.021*y)+.012*sin(.98*strand+.013*z));
#ifdef GL_OES_standard_derivatives
 vec3 dx=dFdx(world)*1000.,dy=dFdy(world)*1000.;
 vec3 r1=cross(dy,n),r2=cross(n,dx);
 float det=dot(dx,r1);
 vec3 slope=(r1*dFdx(bump)+r2*dFdy(bump))*sign(det)/max(abs(det),.001);
 slope*=1.-smoothstep(1.6,3.6,fwidth(bump));
 n=normalize(n-clamp(slope,vec3(-.36),vec3(.36))*(1.-knit));
#endif
 float ao=(1.-(.41*seam+.095*exp(-depth*.09)*compartment)*(1.-shorts))*occlusion;
 if(x<210.)ao*=1.-.25*exp(-abs(clothEdge+2.)*.21);
 float facing=clamp(dot(n,v),.0,1.);
 float tone=.47+.54*max(dot(n,light),0.)+.122*facing+.082*n.y;
 tone+=.115*max(dot(n,normalize(vec3(.71,.3,.62))),.0);
 float spec=pow(max(dot(n,normalize(v+light)),0.),11.);
 float rim=pow(1.-facing,3.75)*(.29+.235*max(0.,n.y));
 vec3 dye=base*(1.-.58*knit)*(1.+.1*exp(-abs(ridge+4.)*.33));
 if(anatomical>.5){
   float mask=smoothstep(-.8,1.,ridge)*definition;
   // Start at the center of each relief panel, spreading to its tendon line.
   if(anatomical>1.5 && fillProgress<1.) {
     float threshold=mix(52.,-6.,fillProgress);
     mask*=smoothstep(threshold-4.,threshold+4.,min(ridge,47.));
   }
   if(anatomical>1.5){paint*=smoothstep(.0,.4,paint);tone=mix(tone,.42+.58*tone,mask*min(1.,paint));}
   if(paint>1.5||anatomical>1.5) dye=mix(dye,vec3(.65882,.86275,.27059),mask*min(1.,paint));
   else if(paint>.5)dye=mix(dye,vec3(.33,.74,.91),mask);
 }
 vec3 fabric=vec3(.119,.132,.16)*(.98-.33*band+.09*fold+.28*stitch);
 fabric+=vec3(.052)*side*(1.-smoothstep(-aa,aa,trim));
 float piping=side*(1.-smoothstep(1.,2.+aa,abs(trim)))*smoothstep(1.,10.,hem);
 fabric=mix(fabric,anatomical>.5?vec3(.70,.91,.32):vec3(.39,.41,.44),.87*piping);
 // Preserve the exercise overlay for covered muscle groups.
 if(anatomical>.5)fabric=mix(fabric,dye,.85*smoothstep(.5,1.,paint)*smoothstep(-1.,3.,ridge)*definition);
 dye=mix(dye,fabric,shorts);
 textureFactor=mix(textureFactor,1.,shorts);
 vec3 lit=dye*(tone*textureFactor)+vec3(.019*spec)+vec3(.96,.98,1.)*rim*(1.-.58*shorts);
 gl_FragColor=vec4(lit*ao,1.);
}
`;
