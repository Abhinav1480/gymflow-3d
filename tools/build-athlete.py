"""Build GYMFLOW's original connected training figure and weighted glTF skeleton.

Requires Python, NumPy and SciPy. Surface nets extract one indexed surface from
a smoothly combined anatomical field. Positions are in metres, relative to hips.
"""
from base64 import b64encode
from pathlib import Path
import json
import struct
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[1]
STEP = .0124
origin = np.array([-.60,-.91,-.20])
grid = np.stack(np.meshgrid(*(np.arange(a,b,STEP) for a,b in zip(origin,[.61,.82,.27])),indexing='ij'),axis=-1)
X,Y,Z = grid.transpose(3,0,1,2)
field = np.full(X.shape,10.)
groups=['Chest','Biceps','Triceps','Shoulders','Upper back','Lower back','Core','Glutes','Quadriceps','Hamstrings','Calves','Forearms']
names=['Pelvis','Lumbar','Thorax','Neck','Head']
points=[[0,0,0],[0,.115,0],[0,.29,0],[0,.486,0],[0,.562,.004]]
parents=[-1,0,1,2,3]
region_shapes=[]

def smooth(d,k):
    global field
    h=np.maximum(k-np.abs(field-d),0)/k
    field=np.minimum(field,d)-h*h*k*.25

def ell(center,radius,k=.012,rotation=0,group=None):
    dx,dy,dz=(grid-np.array(center)).transpose(3,0,1,2)
    a=dx*np.cos(rotation)+dy*np.sin(rotation)
    b=dy*np.cos(rotation)-dx*np.sin(rotation)
    val=np.sqrt((a/radius[0])**2+(b/radius[1])**2+(dz/radius[2])**2)-1
    smooth(val*min(radius),k)
    if group:
        region_shapes.append((group,np.array(center),np.array(radius),rotation))

def profile(center,levels,k=.014):
    x,y,z=center
    a=np.array(levels); h=Y-y
    r=np.maximum(.001,np.interp(h,a[:,0],a[:,1]))
    d=np.maximum(.001,np.interp(h,a[:,0],a[:,2]))
    offset=np.interp(h,a[:,0],a[:,3])
    side=(np.sqrt(((X-x)/r)**2+((Z-z-offset)/d)**2)-1)*np.minimum(r,d)
    smooth(np.maximum.reduce([side,a[0,0]-h,h-a[-1,0]]),k)

def segment(a,b,shape,k=.012):
    a,b=np.array(a),np.array(b); ab=b-a; length=np.linalg.norm(ab); axis=ab/length
    side=np.cross(axis,[0,0,1]);side/=np.linalg.norm(side)
    front=np.cross(side,axis)
    delta=grid-a
    t=(delta@axis)/length
    p=np.array(shape); r=np.maximum(.001,np.interp(t,p[:,0],p[:,1]));d=np.maximum(.001,np.interp(t,p[:,0],p[:,2]))
    v=(np.sqrt((delta@side/r)**2+(delta@front/d)**2)-1)*np.minimum(r,d)
    smooth(np.maximum.reduce([v,-t*length,(t-1)*length]),k)

profile([0,0,0],[[-.113,.05,.052,0],[-.068,.132,.092,-.009],[0,.150,.105,-.01],[.06,.146,.098,0],[.13,.129,.088,.005],[.19,.132,.093,.007],[.27,.156,.105,.008],[.34,.179,.111,.006],[.39,.187,.105,0],[.425,.181,.087,-.003],[.452,.13,.066,-.004],[.49,.052,.052,-.01]])
segment([0,.452,-.005],[0,.585,.004],[(0,.070,.065),(.42,.047,.048),(1,.052,.052)])
profile([0,0,0],[[.542,.023,.04,.035],[.555,.045,.049,.027],[.574,.060,.061,.019],[.595,.070,.071,.014],[.626,.079,.076,.009],[.661,.078,.078,.005],[.69,.081,.083,.001],[.716,.080,.083,-.003],[.745,.070,.074,-.006],[.767,.049,.054,-.008],[.78,.017,.021,-.010],[.782,.001,.003,-.010]])
# Swept crown and side taper follow the head instead of a spherical cap.
ell([-.012,.746,-.010],[.074,.047,.072],.014,rotation=.18)
ell([-.019,.727,.029],[.063,.041,.053],.013,rotation=.26)
ell([0,.558,.061],[.034,.016,.024],.011)
ell([0,.635,.081],[.014,.029,.013])
ell([0,.618,.091],[.018,.011,.015])
ell([0,.591,.075],[.027,.006,.008],.004)
for s in [-1,1]:
    ell([s*.045,.621,.060],[.027,.016,.019],.009,rotation=-s*.21)
    ell([s*.054,.590,.019],[.024,.029,.041],.014,rotation=-s*.25)
    ell([s*.012,.615,.087],[.010,.007,.011],.004)
    ell([s*.08,.637,.003],[.012,.024,.012],.007)
    ell([s*.034,.654,.070],[.031,.007,.010],.005,rotation=s*.12)
    ell([s*.081,.351,.063],[.097,.062,.061],.033,rotation=s*.07,group='Chest')
    ell([s*.096,.334,-.063],[.078,.112,.057],.038,rotation=-s*.22,group='Upper back')
    ell([s*.058,.425,-.054],[.10,.038,.043],.025,rotation=-s*.35,group='Upper back')
    ell([s*.050,.164,-.061],[.048,.121,.040],.022,group='Lower back')
    for y in [.153,.207,.259]:
        ell([s*.036,y,.087],[.042,.030,.022],.020,group='Core')
    ell([s*.100,.190,.051],[.035,.092,.033],.024,rotation=-s*.22,group='Core')
    ell([s*.074,-.020,-.058],[.084,.101,.069],.030,group='Glutes')
    sh=np.array([s*.196,.424,0]);elb=np.array([s*.333,.167,.012]);wr=np.array([s*.440,-.073,.045])
    hip=np.array([s*.094,0,0]);knee=np.array([s*.112,-.411,.024]);ank=np.array([s*.116,-.820,0])
    first=len(names); side='L' if s==-1 else 'R'
    names.extend([side+'.Clavicle',side+'.UpperArm',side+'.Forearm',side+'.Hand',side+'.Thigh',side+'.Shin',side+'.Foot'])
    points.extend([[s*.031,.419,-.005],sh,elb,wr,hip,knee,ank])
    parents.extend([2,first,first+1,first+2,0,first+4,first+5])
    segment([s*.091,.414,-.006],sh,[(0,.051,.056),(1,.070,.072)],.035)
    ell(sh,[.074,.078,.072],.030,rotation=-s*.28,group='Shoulders')
    segment(sh,elb,[(0,.064,.065),(.18,.067,.068),(.40,.059,.063),(.65,.055,.059),(.83,.046,.049),(1,.041,.042)],.018)
    middle=(sh+elb)/2
    ell(middle+[0,0,.030],[.043,.092,.039],.021,s*.45,'Biceps')
    ell(middle+[0,0,-.023],[.047,.097,.040],.021,s*.45,'Triceps')
    segment(elb,wr,[(0,.043,.045),(.15,.050,.050),(.32,.047,.046),(.64,.036,.033),(.87,.027,.024),(1,.026,.023)],.014)
    region_shapes.append(('Forearms',(elb+wr)/2,np.array([.052,.143,.055]),s*.43))
    ell(wr+[s*.008,-.016,.001],[.031,.042,.025],.014,s*.35)
    for j in range(4):
        dx=(j-1.5)*.0155
        ell(wr+[s*(.016+dx),-.055-(.007 if j in (1,2) else 0),.013],[.0075,.031,.0085],.003,s*.16)
    ell(wr+[-s*.021,-.025,.024],[.012,.029,.012],.009,-s*.35)
    segment(hip,knee,[(0,.093,.094),(.12,.099,.103),(.30,.097,.098),(.55,.079,.085),(.81,.060,.067),(1,.057,.057)],.028)
    thigh=(hip+knee)/2
    ell(thigh+[s*.033,.01,.023],[.052,.151,.059],.025,s*.10,'Quadriceps')
    ell(thigh+[-s*.026,-.062,.037],[.043,.100,.040],.021,-s*.13,'Quadriceps')
    ell(thigh+[s*.012,.02,-.045],[.065,.156,.045],.024,s*.08,'Hamstrings')
    ell(knee+[0,0,.026],[.052,.059,.042],.018,group='Quadriceps')
    segment(knee,ank,[(0,.054,.054),(.16,.057,.062),(.30,.064,.069),(.48,.057,.059),(.68,.037,.042),(.90,.028,.034),(1,.030,.032)],.016)
    ell(.65*knee+.35*ank+[0,.005,-.039],[.054,.107,.045],.021,group='Calves')
    ell(ank+[0,-.031,.047],[.054,.046,.100],.017)
    ell(ank+[0,-.049,.103],[.055,.031,.075],.012)
    ell(ank+[0,-.032,-.025],[.043,.044,.038],.018)

# Resolve checkerboard face signs before extraction. Each crossed face must be
# covered by two neighbouring triangles, including between the fingers.
for repair in range(12):
    changes=0
    for i,j in [(0,1),(0,2),(1,2)]:
        step=np.eye(3,dtype=int); origin_face=np.zeros(3,dtype=int)
        offsets=[origin_face,step[i],step[i]+step[j],step[j]]
        def square(offset):
            bounds=tuple(slice(int(offset[k]),int(offset[k])-1 or None) if k in (i,j) else slice(None) for k in range(3))
            return field[bounds]
        values=np.stack([square(off) for off in offsets],axis=-1)
        sign=values<=0
        bad=(sign[...,0]==sign[...,2])&(sign[...,1]==sign[...,3])&(sign[...,0]!=sign[...,1])
        for position in np.argwhere(bad):
            choice=np.argmin(np.abs(values[tuple(position)]))
            key=tuple(position+offsets[choice]);field[key]=-field[key];changes+=1
    if not changes:break
assert not changes
# A surface-net cell emits one vertex, shared by every adjacent quad.
corner=np.array([[x,y,z] for x in (0,1) for y in (0,1) for z in (0,1)])
edges=[(a,b) for a in range(8) for b in range(a+1,8) if abs(corner[a]-corner[b]).sum()==1]
vals=np.stack([field[tuple(slice(int(i),int(i)-1 or None) for i in c)] for c in corner],axis=-1)
cells=np.argwhere((vals.min(-1)<=0)&(vals.max(-1)>0))
ids=np.full(vals.shape[:-1],-1,dtype=np.int32);ids[tuple(cells.T)]=np.arange(len(cells))
cv=vals[tuple(cells.T)]; accum=np.zeros((len(cells),3));hits=np.zeros(len(cells))
for i,j in edges:
    a,b=cv[:,i],cv[:,j];mask=(a<=0)!=(b<=0)
    t=a[mask]/(a[mask]-b[mask])
    accum[mask]+=corner[i]+t[:,None]*(corner[j]-corner[i])
    hits[mask]+=1
v=origin+(cells+accum/hits[:,None])*STEP
tris=[]
for axis in range(3):
    a=np.take(field,range(field.shape[axis]-1),axis=axis)
    b=np.take(field,range(1,field.shape[axis]),axis=axis)
    positions=np.argwhere((a<=0)!=(b<=0))
    i=(axis+1)%3;j=(axis+2)%3;ei=np.eye(3,dtype=int)[i];ej=np.eye(3,dtype=int)[j]
    q=np.stack([ids[tuple((positions+d).T)] for d in [-ei-ej,-ej,ei*0,-ei]],axis=1)
    flip=a[tuple(positions.T)]>0
    q[flip]=q[flip,::-1]
    tris.extend([q[:,[0,1,2]],q[:,[0,2,3]]])
faces=np.concatenate(tris); assert faces.min()>=0
# Triangles linked through all 3 edges define a single connected skin.
edge=np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
adj=coo_matrix((np.ones(len(edge)),edge.T),shape=(len(v),len(v)))
components,labels=connected_components(adj,directed=False);assert components==1,components
normal=np.zeros_like(v)
face_norm=np.cross(v[faces[:,1]]-v[faces[:,0]],v[faces[:,2]]-v[faces[:,0]])
for j in range(3):np.add.at(normal,faces[:,j],face_norm)
normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=1,keepdims=True))
def smoothstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
x,y,z=v.T; ax=np.abs(x)
for side,s in enumerate([-1,1]):
    wrist=np.array(points[8+side*7])
    for part,delta in [('IndexPair',[-.004,-.037,.011]),('OuterPair',[.029,-.036,.008]),('Thumb',[-.023,-.016,.019])]:
        names.append(('L' if s==-1 else 'R')+'.'+part)
        points.append(wrist+np.array(delta)*[s,1,1]);parents.append(8+side*7)
points=np.array(points)
arm=smoothstep(.14,.245,ax)*smoothstep(.075,.20,y+2*np.maximum(0,ax-.20))
leg=1-smoothstep(-.10,.03,y)
trunk=(1-arm)*(1-leg)
weights=np.zeros((len(v),len(names)))
def add_chain(indices,volume,transitions):
    remaining=volume.copy()
    for bone,step in zip(indices,transitions):
        weights[:,bone]+=remaining*(1-step);remaining=remaining*step
    weights[:,indices[-1]]+=remaining
add_chain([0,1,2,3,4],trunk,[smoothstep(.065,.18,y),smoothstep(.205,.335,y),smoothstep(.454,.514,y),smoothstep(.535,.585,y)])
for side,s in enumerate([-1,1]):
    first=5+7*side; belongs=((x*s)>=0)
    sh,el,wr=points[first+1:first+4];knee=points[first+5];ank=points[first+6]
    fore=unit=lambda v:v/np.linalg.norm(v)
    elbow_t=(v-el)@fore(wr-sh);wrist_t=(v-wr)@fore(wr-el)
    add_chain(range(first,first+4),arm*belongs,[smoothstep(.150,.216,ax),smoothstep(-.055,.052,elbow_t),smoothstep(-.030,.029,wrist_t)])
    add_chain(range(first+4,first+7),(1-arm)*leg*belongs,[smoothstep(-.065,.065,knee[1]-y),smoothstep(-.038,.035,ank[1]-y)])
for side,s in enumerate([-1,1]):
    hand_index=8+side*7;wrist=points[hand_index];dx=(x-wrist[0])*s
    lower=weights[:,hand_index]*smoothstep(.024,.054,wrist[1]-y)
    thumb=smoothstep(.011,.026,-dx)*smoothstep(.010,.024,z-wrist[2])
    outer=smoothstep(.005,.019,dx)
    j=19+side*3
    weights[:,j]=lower*(1-thumb)*(1-outer)
    weights[:,j+1]=lower*(1-thumb)*outer
    weights[:,j+2]=lower*thumb
    weights[:,hand_index]-=lower
top=np.argsort(-weights,axis=1)[:,:4]
w=np.take_along_axis(weights,top,axis=1);w/=w.sum(1,keepdims=True)
w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1)
assert np.min(w)>=0 and np.all(w.sum(1)==255)
# Additional landmarks separate the individual heads and bilateral muscle bellies.
for side in [-1,1]:
    for g,c,r,angle in [
        ('Chest',[.081,.386,.088],[.087,.033,.036],.13),
        ('Chest',[.083,.324,.087],[.082,.029,.032],-.12),
        ('Shoulders',[.215,.422,.039],[.047,.056,.037],.20),
        ('Shoulders',[.224,.425,-.025],[.047,.060,.040],.29),
        ('Upper back',[.125,.291,-.067],[.060,.109,.040],-.29),
        ('Upper back',[.041,.400,-.059],[.060,.062,.042],-.35),
        ('Quadriceps',[.158,-.167,.037],[.054,.138,.054],.10),
        ('Hamstrings',[.062,-.196,-.054],[.044,.148,.046],-.10),
        ('Calves',[.092,-.531,-.046],[.034,.095,.044],-.15),
        ('Calves',[.144,-.550,-.043],[.031,.081,.037],.14),
    ]:
        region_shapes.append((g,np.array(c)*[side,1,1],np.array(r),angle*side))
scores=np.zeros((len(v),len(groups)))
bellies=[]
for g,c,r,angle in region_shapes:
    a=(v-c).copy()
    a[:,0],a[:,1]=(a[:,0]*np.cos(angle)+a[:,1]*np.sin(angle)).copy(),(a[:,1]*np.cos(angle)-a[:,0]*np.sin(angle)).copy()
    score=np.exp(-.56*((a/r)**2).sum(1))
    bellies.append(score)
    scores[:,groups.index(g)]=np.maximum(scores[:,groups.index(g)],score)
broad=np.array(groups,dtype=object)[scores.argmax(1)]
regions=broad.copy()
regions[(broad=='Chest')&(y>.365+.17*(ax-.075))]='Upper chest'
shoulder=broad=='Shoulders'
regions[shoulder]='Side deltoids'
regions[shoulder&(z>.034)]='Front deltoids'
regions[shoulder&(z<-.031)]='Rear deltoids'
back=np.isin(broad,['Upper back','Lower back'])&(z<-.020)
# The trapezius narrows towards the lower spine. The latissimus fans up and
# outward from the lower back. The medial scapular area stays independently selectable.
regions[back]='Lower back'
regions[back&(y>.247+.25*ax)]='Upper back'
lat_border=.024+.19*(y-.16)+1.35*(y-.24)**2
lat=back&(ax>lat_border)&(y>.089+.15*(ax/.17)**1.65)&(y<.289+.62*ax)
regions[lat]='Latissimus dorsi'
trap_width=.012+.73*np.maximum(0,y-.255)
trap=back&(y>.247)&(ax<trap_width)&(y<.485-.10*ax)
regions[trap]='Trapezius'
regions[broad=='Core']='Abdominals'
regions[(broad=='Core')&(ax>.058+.12*np.abs(y-.18))]='Obliques'
groups=['Chest','Upper chest','Front deltoids','Side deltoids','Rear deltoids','Trapezius','Latissimus dorsi','Upper back','Lower back','Biceps','Triceps','Forearms','Abdominals','Obliques','Glutes','Quadriceps','Hamstrings','Calves']
group=np.array([groups.index(r)+1 for r in regions],dtype=np.uint8)
neutral=(y>.482)|((y>.435)&(ax<.061))|((y>-.066)&(y<.064)&(ax<.121)&(z>.032))|((arm>.7)&(y<-.064))|(y<-.794)
group[neutral]=0
ordered=np.sort(scores,axis=1)
bellies=np.sort(np.stack(bellies,axis=1),axis=1)
definition=np.clip((bellies[:,-1]-bellies[:,-2])*4.6,0,1)
color=np.full((len(v),3),[.67,.43,.31]);shirt=(y>.027)&(y<.447+np.minimum(.075,ax*.43))&((arm<.55)|(y>.345))
color[shirt]=[.18,.30,.31]
# Set-in sleeves, side inserts and collar are part of the same weighted surface.
color[shirt&(ax>.125)&(z<.035)]=[.115,.195,.205]
color[shirt&(y>.443)&(ax<.091)]=[.09,.135,.14]
sleeve=shirt&(y<.36)&(ax>.167)
color[sleeve]=[.50,.65,.30]
logo=shirt&(x>.065)&(x<.097)&(y>.376)&(y<.381)&(z>.07)
color[logo]=[.75,.90,.55]
short=((leg>.2)|(y<.05))&(y>-.212)&(arm<.20)
color[short]=[.135,.165,.195]
color[short&(y>.018)]=[.09,.105,.12]
color[short&(ax>.151)&(z>.00)&(z<.024)]=[.42,.57,.26]
color[(y<-.741)&(y>-.817)]=[.85,.86,.80]
color[(y<-.795)]=[.67,.70,.66]
color[(y<-.864)]=[.24,.28,.29]
color[(y<-.81)&(y>-.846)&(z>.02)&(z<.094)&((np.floor(z/.013)%2)==0)]=[.32,.37,.37]
# Hair follows a high, shaped hairline with shorter sides at the temples.
hairline=.683-.048*np.clip((.018-z)/.076,0,1)-.015*np.clip(ax/.084,0,1)
hairline+=.007*np.sin(x*27+.4)*np.clip((z+.005)/.07,0,1)
hair=y>hairline
grain=.5+.5*np.cos(225*(x+.22*y-.33*z))
color[hair]=np.array([.10,.069,.056])+grain[hair,None]*[.071,.046,.032]
# A ribbed collar and bilateral shoulder seams follow the jersey panels.
collar=shirt&(y>.420)&(np.sqrt((x/.09)**2+((z+.003)/.069)**2)<1.06)
color[collar]=[.072,.119,.13]
seam=shirt&(ax>.116)&(ax<.154)&(np.abs(y-(.434-(ax-.116)*.46))<.005)
color[seam]=[.42,.52,.47]
# Dark brows, lids and lips use the same head vertices; eyes get separate small meshes in the scene.
color[(np.abs(ax-.034)<.021)&(np.abs(y-.659)<.004)&(z>.052)]=[.20,.13,.105]
color[(ax<.019)&(np.abs(y-.592)<.003)&(z>.070)]=[.49,.285,.235]
# Bundle a valid, portable GLB plus its offline WebView transport representation.
buf=bytearray();views=[];accessors=[]
def accessor(data,component,type_,target=None,normalized=False,bounds=False):
    while len(buf)%4:buf.append(0)
    data=np.ascontiguousarray(data);n=len(data);start=len(buf);buf.extend(data.tobytes())
    view={'buffer':0,'byteOffset':start,'byteLength':data.nbytes}
    if target==34962 and data.dtype.itemsize==1:
        width=data.size//n
        if width%4:
            padded=np.pad(data.reshape(n,width),((0,0),(0,4-width%4)))
            del buf[start:]
            buf.extend(padded.tobytes())
            view.update(byteLength=padded.nbytes,byteStride=padded.shape[1])
    if target:view['target']=target
    idx=len(views);views.append(view)
    a={'bufferView':idx,'componentType':component,'count':n,'type':type_}
    if normalized:a['normalized']=True
    if bounds:a.update(min=data.min(0).tolist(),max=data.max(0).tolist())
    accessors.append(a);return len(accessors)-1
attrs={'POSITION':accessor(v.astype('<f4'),5126,'VEC3',34962,bounds=True),
       'NORMAL':accessor(normal.astype('<f4'),5126,'VEC3',34962),
       'COLOR_0':accessor(np.round(color*255).astype('u1'),5121,'VEC3',34962,True),
       'JOINTS_0':accessor(top.astype('u1'),5121,'VEC4',34962),
       'WEIGHTS_0':accessor(w.astype('u1'),5121,'VEC4',34962,True),
       '_MUSCLE':accessor(group.astype('u1'),5121,'SCALAR',34962),
       '_DEFINITION':accessor(np.round(definition*255).astype('u1'),5121,'SCALAR',34962,True)}
assert len(v)<65536
idx=accessor(faces.reshape(-1).astype('<u2'),5123,'SCALAR',34963)
inv=np.repeat(np.eye(4)[None],len(names),axis=0);inv[:,3,:3]=-points
ib=accessor(inv.astype('<f4'),5126,'MAT4')
nodes=[]
for i,name in enumerate(names):
    children=[j for j,p in enumerate(parents) if p==i]
    node={'name':name,'translation':(points[i]-(points[parents[i]] if parents[i]>=0 else 0)).tolist()}
    if children:node['children']=children
    nodes.append(node)
nodes.append({'mesh':0,'skin':0,'name':'GYMFLOW Athlete'})
gltf={'asset':{'version':'2.0','generator':'GYMFLOW original procedural anatomical mesh'},
 'scene':0,'scenes':[{'nodes':[0,len(names)]}],'nodes':nodes,'skins':[{'name':'Athlete skeleton','joints':list(range(len(names))),'skeleton':0,'inverseBindMatrices':ib}],
 'meshes':[{'name':'Continuous athlete surface','primitives':[{'attributes':attrs,'indices':idx,'material':0}]}],
 'materials':[{'name':'Training kit and skin','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.8}}],
 'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors,
 'extras':{'muscles':groups,'bindPoints':points.tolist(),'skinComponents':int(components)}}
js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf.extend(b'\0'*(-len(buf)%4))
glb=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf
(ROOT/'mobile/assets/athlete.glb').write_bytes(glb)
(ROOT/'mobile/src/trainer/athleteData.ts').write_text("// Generated by tools/build-athlete.py from the original GLB.\nexport const athleteGlb='"+b64encode(glb).decode()+"';\n",encoding='utf8')
print(f'{len(v):,} vertices, {len(faces):,} triangles, {len(names)} joints, {len(glb):,} bytes, {components} connected surface.')
