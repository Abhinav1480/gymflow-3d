// Bind-space panels of the fitted anatomy suit. One field drives normals, dye and hit tests.
// Coordinates are scaled by 1000 here for legibility. Fibre paths stay fixed during motion.
export const relief = String.raw`
precision highp float;
varying highp vec3 normal,world,rest;

uniform vec3 eye,light;
uniform float pickId,anatomical,tints[19];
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
 float knit=0.,occlusion=1.;
 vec3 base=vec3(.514,.516,.546);
 if(y>560.){
  float socket=length(vec2((x-32.)/19.,(y-655.)/10.));
  occlusion-=smoothstep(64.,83.,z)*(.32*exp(-socket*socket)+.26*exp(-abs(y-604.)*.35)*(1.-smoothstep(15.,30.,x)));
  occlusion-=.13*exp(-abs(y-568.)*.05);
 }else if(x>220.&&y>-220.||x>145.&&y>321.&&y<492.&&abs(z)<(x-120.)*.93){
  float angle=atan(x-(y>167.?333.-.533*(y-167.):333.-.446*(y-167.)),z-(y>167.?6.:12.-.138*(y-167.)));
  float u=angle*51.;
  if(y>288.){
   float cap=y-397.-.35*u+.0030*u*u;
   layer(panel(u-1.,cap,41.,86.),3.,tints[3],u+.20*cap);
   layer(panel(u-58.+.16*cap,cap,34.,86.),4.,tints[4],u+.1*cap);
   layer(panel(u-109.+.19*cap,cap+7.,33.,77.),5.,tints[5],u+.25*cap);
  }
  if(y>160.){
   float a=y-267.;
   layer(panel(u-1.+a*.15,a,max(12.,47.-.00165*a*a),110.),10.,tints[10],u+.14*a);
   layer(panel(u-78.-a*.18,a+4.,31.,93.),11.,tints[11],u-.22*a);
   layer(panel(160.-abs(u),a-4.,48.,98.),11.,tints[11],u+.23*a);
  }else if(y>-63.){
   float f=y-58.;
   float r=u-.33*f;
   layer(panel(r+20.,f+5.,35.,106.),12.,tints[12],r);
   layer(panel(r-39.,f-6.,26.,108.),12.,tints[12],r-.11*f);
   layer(panel(r-90.,f+6.,25.,99.),12.,tints[12],r);
   layer(panel(160.-abs(u),f,37.,105.),12.,tints[12],u+.22*f);
  }else{knit=.65;}
 }else if(y>23.){
  if(y>435.&&z>0.){
   float cord=x-.36*(y-448.);
   layer(panel(cord-12.,y-505.,9.,59.),6.,0.,cord);
   layer(panel(cord-36.,y-504.,13.,52.),6.,0.,cord);
  }
  if(z>0.){
   float collar=y-.12*x+.0014*(x-52.)*(x-52.);
   layer(panel(x-109.,collar-448.,77.,5.),0.,0.,collar);
   float h=y-375.+.12*(x-72.);
   float pec=panel(x-91.-.05*h,h,87.,max(19.,78.-.00182*x*x));
   float f=h*(1.+.003*x)+.0017*(x-83.)*(x-83.);
   layer(min(pec,(z-25.)*.6),y>411.?2.:1.,mix(tints[1],tints[2],smoothstep(408.,414.,y)),f);
   float a=x+.00027*(y-196.)*(y-196.);
   float row=y+.20*x+.00165*x*x;
   layer(panel(a-42.,row-298.,37.,16.),13.,tints[13],a+.23*y);
   layer(panel(a-42.,row-251.,38.,31.),13.,tints[13],a-.15*y);
   layer(panel(a-39.,y+.06*x-177.,35.,31.),13.,tints[13],a-.08*y);
   layer(panel(a-37.,y-.08*x-84.,32.,58.),13.,tints[13],a-.12*y);
   float flank=x-.00087*(y-178.)*(y-178.);
   layer(panel(flank-108.,y-.46*(x-102.)-127.,31.,74.),14.,tints[14],flank+.47*y);
   float rib=y-.72*(x-108.);
   for(int i=0;i<4;i++){
    float b=float(i);
    layer(panel(x-111.-b*7.,rib-203.-31.*b,31.,14.),14.,tints[14],rib);
   }
  }else{
   float edge=11.+.72*(y-244.);
   float trap=min(panel(x-48.,y-392.+.0018*x*x,103.,143.),min(x-3.,min((edge-x)*.63,.47*(y-204.)-x)));
   trap=min(trap,50.-.43*(y-485.)-x+56.);layer(trap,6.,tints[6],y-.73*x+.0016*(y-430.)*(y-430.));
   layer(panel(x-126.,y+.29*x-425.,61.,54.),8.,tints[8],y+.32*x);
   float lat=x-80.-.44*(y-238.);
   layer(panel(lat,y-.32*x-208.,49.,102.),7.,tints[7],lat-.0014*(y-217.)*(y-217.));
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
   layer(panel(sweep,h-27.,36.,172.),16.,tints[16],sweep);
   layer(panel(u-84.+.00105*h*h,h-4.,42.,158.),16.,tints[16],u+.001*h*h);
   layer(panel(u+54.+.25*h,h+53.,32.,106.),16.,tints[16],u+.27*h);
   layer(panel(u+105.-.44*h,h-54.,34.,129.),16.,tints[16],u-.45*h);
   layer(panel(195.-abs(u+.12*h),h-18.,46.,167.),17.,tints[17],u+.12*h);
   layer(panel(u-140.+.21*h,h+11.,23.,151.),17.,tints[17],u+.21*h);
   layer(panel(u+138.-.1*h,h+30.,18.,134.),17.,tints[17],u-.1*h);
   layer(panel(u,y+386.,32.,32.),0.,0.,u);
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
 // Continuous opaque training shorts and glove cuffs.
 float hem=-102.+.15*x,waist=43.-.09*x;
 if(x<212.&&y<waist&&y>hem){
   float border=min(waist-y,y-hem);
   knit=.76+.15*step(y,waist-19.);
   if(border<3.||abs(y-waist+18.)<1.)knit=.39;
   ridge=13.;strand=x+.26*y;region=z< -33.?15.:0.;paint=region>0.?tints[15]:0.;
 }
 if(pickId>=0.){gl_FragColor=vec4((ridge> -5.?region:pickId)/255.,0.,0.,1.);return;}
 vec3 n=normalize(normal),v=normalize(eye-world);
 float compartment=smoothstep(-2.,2.,ridge);
 float depth=max(ridge,0.);
 float seam=exp(-abs(ridge)*.48);
 float bump=(1.-exp(-depth*.051))*4.8-.60*seam;
 float grain=strand*1.47+.6*sin(.093*strand+.027*y)+.44*sin(.41*strand+.016*z);
 float fiber=.5+.5*cos(grain);
 float textureFactor=1.-compartment*(.052*fiber+.034*sin(.39*strand+.01*y));
#ifdef GL_OES_standard_derivatives
 vec3 dx=dFdx(world)*1000.,dy=dFdy(world)*1000.;
 vec3 r1=cross(dy,n),r2=cross(n,dx);
 float det=dot(dx,r1);
 vec3 slope=(r1*dFdx(bump)+r2*dFdy(bump))*sign(det)/max(abs(det),.001);
 n=normalize(n-clamp(slope,vec3(-.36),vec3(.36))*(1.-knit));
#endif
 float ao=(1.-.30*seam-.10*exp(-depth*.09)*compartment)*occlusion;
 float facing=clamp(dot(n,v),.0,1.);
 float tone=.36+.63*max(dot(n,light),0.)+.105*facing+.09*n.y;
 float spec=pow(max(dot(n,normalize(v+light)),0.),24.);
 float rim=pow(1.-facing,3.)*(.36+.35*max(0.,n.y));
 vec3 dye=base*(1.-.57*knit);
 if(anatomical>.5){
   float mask=smoothstep(-.8,1.,ridge);
   if(anatomical>1.5)paint*=smoothstep(.0,.4,paint);
   if(paint>1.5||anatomical>1.5) dye=mix(dye,mix(vec3(.51,.71,.08),vec3(.735,.976,.224),smoothstep(0.,32.,depth)),mask*min(1.,paint));
   else if(paint>.5)dye=mix(dye,vec3(.33,.74,.91),mask);
 }
 vec3 lit=dye*(tone*textureFactor)+vec3(.09*spec)+vec3(.70,.79,1.)*rim;
 gl_FragColor=vec4(lit*ao,1.);
}
`;
