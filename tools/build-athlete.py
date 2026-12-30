"""Build GYMFLOW's original connected training figure and weighted glTF skeleton.

Requires Python, NumPy and SciPy. Uses the CC0 MakeHuman hm08 topology. Positions are in metres, relative to hips.
"""
from base64 import b64encode
from pathlib import Path
import json
import struct
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

ROOT = Path(__file__).resolve().parents[1]
groups=['Chest','Biceps','Triceps','Shoulders','Upper back','Lower back','Core','Glutes','Quadriceps','Hamstrings','Calves','Forearms']
names=['Pelvis','Lumbar','Thorax','Neck','Head']
points=[[0,0,0],[0,.115,0],[0,.29,0],[0,.486,0],[0,.562,.004]]
parents=[-1,0,1,2,3]
region_shapes=[]

def ell(center,radius,k=.012,rotation=0,group=None):
    if group:region_shapes.append((group,np.array(center),np.array(radius),rotation))

for s in [-1,1]:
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
    ell(sh,[.073,.070,.072],.030,rotation=-s*.28,group='Shoulders')
    middle=(sh+elb)/2
    ell(middle+[0,0,.030],[.043,.092,.039],.021,s*.45,'Biceps')
    ell(middle+[0,0,-.023],[.047,.097,.040],.021,s*.45,'Triceps')
    region_shapes.append(('Forearms',(elb+wr)/2,np.array([.052,.143,.055]),s*.43))
    thigh=(hip+knee)/2
    ell(thigh+[s*.033,.01,.023],[.052,.151,.059],.025,s*.10,'Quadriceps')
    ell(thigh+[-s*.026,-.062,.037],[.043,.100,.040],.021,-s*.13,'Quadriceps')
    ell(thigh+[s*.012,.02,-.045],[.065,.156,.045],.024,s*.08,'Hamstrings')
    ell(knee+[0,0,.026],[.052,.059,.042],.018,group='Quadriceps')
    ell(.65*knee+.35*ank+[0,.005,-.039],[.054,.107,.045],.021,group='Calves')
from fit_studio import fitted_mesh
v,faces=fitted_mesh(ROOT)
# Triangles linked through all 3 edges define a single connected skin.
edge=np.concatenate([faces[:,[0,1]],faces[:,[1,2]],faces[:,[2,0]]])
adj=coo_matrix((np.ones(len(edge)),edge.T),shape=(len(v),len(v)))
components,labels=connected_components(adj,directed=False);assert components==1,components
# Smooth cell boundaries, preserving the small joints and contact surface.
ring=(adj+adj.T).tocsr()
degree=np.maximum(1,ring.sum(1).A1)[:,None]
for factor in (.26,-.21):
    v+=factor*(ring@v/degree-v)
from sculpt import sculpt
sculpt(v,ring,degree)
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
arm=smoothstep(.133,.235,ax)*smoothstep(.075,.20,y+2*np.maximum(0,ax-.20))
leg=(1-arm)*(1-smoothstep(-.10,.03,y))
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
# Consistent closed outlines for paired pecs and the deltoid insertion.
pec=((np.abs((ax-.091)/.089)**2.45+np.abs((y-.375+.14*(ax-.073))/(.076-.026*(ax/.18)**3))**2.35)<1)&(z>.044)
group[(group<=2)&(group>0)&~pec]=0
group[pec]=1
group[pec&(y>.411)]=2
group[(arm>.65)&(y<.18)&(y>-.047)]=12
group[(arm>.65)&(y>=.18)&(y<.34)]=np.where(z[(arm>.65)&(y>=.18)&(y<.34)]>.008,10,11)
group[(y<-.389)&(y>-.758)&(ax<.21)]=18
group[(y<-.055)&(y>=-.389)&(ax<.205)]=np.where(z[(y<-.055)&(y>=-.389)&(ax<.205)]>.003,16,17)
group[(arm>.65)&(y<-.047)]=0
ordered=np.sort(scores,axis=1)
bellies=np.sort(np.stack(bellies,axis=1),axis=1)
definition=np.clip((bellies[:,-1]-bellies[:,-2])*2.0,0,1)
definition=.42+.58*np.sqrt(definition)
definition[pec]=np.clip(1-((ax[pec]-.081)/.083)**2-((y[pec]-.352)/.069)**2,.18,1)
# Stable suit seams and occlusion in the folds between muscle compartments.
adjacent=np.roll(faces,1,axis=1).ravel()
border=(group[faces.ravel()]!=group[adjacent])&~np.isin(group[adjacent],[1,2])
definition[np.unique(faces.ravel()[border])]*=.89
# Soft anatomical relief baked into the suit, excluding the head and hands.
v+=normal*(.0015*definition*(group>0))[:,None]
normal[:]=0
face_norm=np.cross(v[faces[:,1]]-v[faces[:,0]],v[faces[:,2]]-v[faces[:,0]])
for j in range(3):np.add.at(normal,faces[:,j],face_norm)
normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=1,keepdims=True))
color=np.full((len(v),3),[.49,.505,.54])
color[y<-.784]=[.30,.32,.36]
color[y<-.876]=[.15,.16,.18]
color[(y>.59)&(y<.603)&(ax<.022)&(z>.091)]=[.34,.35,.37]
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
gltf={'asset':{'version':'2.0','generator':'GYMFLOW Studio / MakeHuman hm08 CC0'},
 'scene':0,'scenes':[{'nodes':[0,len(names)]}],'nodes':nodes,'skins':[{'name':'Athlete skeleton','joints':list(range(len(names))),'skeleton':0,'inverseBindMatrices':ib}],
 'meshes':[{'name':'Continuous athlete surface','primitives':[{'attributes':attrs,'indices':idx,'material':0}]}],
 'materials':[{'name':'Training kit and skin','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.8}}],
 'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors,
 'extras':{'muscles':groups,'bindPoints':points.tolist(),'skinComponents':int(components)}}
from forge_atlas import add_explorer
add_explorer(gltf,buf)
from press_grip import add_grip
add_grip(gltf,accessor)
gltf['buffers'][0]['byteLength']=len(buf)
js=json.dumps(gltf,separators=(',',':')).encode();js+=b' '*(-len(js)%4);buf.extend(b'\0'*(-len(buf)%4))
glb=struct.pack('<4sII',b'glTF',2,28+len(js)+len(buf))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(buf),b'BIN\0')+buf
(ROOT/'mobile/assets/athlete.glb').write_bytes(glb)
(ROOT/'mobile/src/trainer/athleteData.ts').write_text("// Generated by tools/build-athlete.py from the original GLB.\nexport const athleteGlb='"+b64encode(glb).decode()+"';\n",encoding='utf8')
print(f'{len(v):,} vertices, {len(faces):,} triangles, {len(names)} joints, {len(glb):,} bytes, {components} connected surface.')
