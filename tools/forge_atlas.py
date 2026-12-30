"""Author the paired explorer nodes from the motion rig, sharing vertex and index storage."""
import numpy as np

# Anatomy uses the model's own left (+X), rather than the observer's left.
parts = [
    ('Pectoralis', 'Chest'), ('Deltoid', 'Shoulders'), ('Biceps', 'Biceps'),
    ('Triceps', 'Triceps'), ('Forearm', 'Forearms'), ('RectusAbdominis', 'Abs'),
    ('Oblique', 'Obliques'), ('Trapezius', 'Traps'), ('Latissimus', 'Lats'),
    ('ErectorSpinae', 'Lower back'), ('Gluteal', 'Glutes'), ('Quadriceps', 'Quadriceps'),
    ('Hamstrings', 'Hamstrings'), ('Calf', 'Calves'), ('Neck', 'Neck'),
    ('Adductor', 'Adductors')
]

def smooth(x,lo,hi):
    u=np.clip((x-lo)/(hi-lo),0,1)
    return u*u*(3-2*u)

def sculpt_kit(v):
    """Coordinates in the same bind frame as the relief shader."""
    sx,y,z=(v*1000).T.copy()
    x=abs(sx)
    def bell(d,w): return np.exp(-(d/w)**2)
    front=smooth(z,20,75)
    # Broader jaw and chin, brow arches and planar cheeks.
    jaw=bell(y-592,30)*smooth(z,-35,20)
    a=x*(1+.057*jaw+.022*bell(y-566,16)-.044*smooth(y,542,601))
    # Bring the ears inward and reduce the alar width without moving the sockets.
    a-=smooth(x,70,89)*6.5*bell(y-640,35)
    a-=1.85*front*bell(y-627,16)*bell(x-13,8)
    depth=z+front*(1.5*bell(y-575,14)*bell(x,28)-7*bell(y-671+.09*x,15)*bell(x-32,25)
                   -5.8*bell(y-590,6)*bell(x,21)+1.9*bell(y-605,5)*bell(x,14)
                   -3*bell(y-627,16)*bell(x-49,17)-2*bell(y-605,8)*bell(x,28))
    # Fan the deltoid into the upper arm and separate the pec from the cap.
    cap=bell(y-411,68)*smooth(x,137,213)
    depth+=cap*(z*.125)-front*6*bell(x-155+.6*(y-399),10)*bell(y-397,48)
    a-=10*cap+6*bell(y-334,95)*smooth(x,174,240)
    a+=4*bell(y-277,57)*smooth(x,198,240)
    depth+=front*bell(x-92,73)*(6*bell(y-340,40)-5*bell(y-304+.12*(x-60),12))
    # Tighten the ribcage and take volume off both arm segments.
    arm=smooth(x,157,210)*smooth(y,-40,60)
    axis=np.interp(y,[0,95,163,265,365,425,500],[407,365,334,272,230,207,170])
    scale=.076*bell(y-277,87)+.04*bell(y-92,60)
    a-=arm*scale*(x-axis)
    depth-=arm*(z-16)*scale
    torso=(1-arm)*smooth(y,-18,109)*(1-smooth(y,459,518))
    a*=1-torso*(.036+.034*bell(y-362,90)+.03*bell(y-148,53))
    depth*=1-torso*(.068+.049*bell(y-358,88))
    neck=bell(y-523,42)*(1-smooth(x,51,107))
    a*=1-.082*neck
    depth*=1-.05*neck
    # Wrist taper, rounded palm and softly flexed fingertips.
    hand=smooth(x,365,407)*smooth(-y,32,96)
    a+=hand*((x-440)*.24-26*bell(y+193,32))
    depth+=hand*(z-51)*(.21-.32*smooth(-y,120,205))
    h=y+hand*(y+65)*.335
    h+=9*smooth(y,674,764)-13*bell(y-493,48)*smooth(x,40,110)
    # Smooth opaque compression panel under the low V of the obliques.
    panel=(1-smooth(x,64,112))*bell(y+14,71)*smooth(z,42,89)
    depth+=panel*(109-.0015*x*x-depth)
    # Closed-mouth smile with lifted corners. Move the cheeks and lower lids
    # with the lip corners while keeping the centre line and the jaw stable.
    smile=front*bell(y-599,14)*bell(x-25,14)
    h+=4.4*smile+front*(3.6*bell(x-40,21)*bell(y-627,18)
                       +0.82*bell(x-32,16)*bell(y-648,6)
                       +1.5*bell(x-28,21)*bell(y-674,10))
    a+=2.25*smile
    depth+=front*2.4*bell(x-39,23)*bell(y-631,21)-1.5*smile
    # A low crop shares the skull vertices and weights. Keep the back close
    # for bench contact, with a little more length over the crown.
    crown=smooth(y,680,772)
    h+=8*crown
    a+=1.7*smooth(y,660,719)*smooth(x,27,66)
    depth+=1.9*smooth(y,694,742)*smooth(z,17,55)
    # Shape the vastus medialis, lateral sweep, patella, tibialis and gastrocnemius.
    leg=(1-smooth(x,201,248))*smooth(-y,0,105)
    a-=leg*((x-107)*.11*bell(y+167,138)+3*bell(y+284,80))
    depth+=leg*front*(8*bell(x-78,25)*bell(y+308,59)+6*bell(x-110,27)*bell(y+390,25)
                     -4*bell(x-116,42)*bell(y+356,12)+4*bell(x-139,18)*bell(y+539,88))
    depth-=leg*smooth(-z,18,68)*bell(y+550,78)*(7*bell(x-93,23)+6*bell(x-143,24)-4*bell(x-117,9))
    v[:]=np.stack((a*np.sign(sx),h,depth),1)/1000

def panels(v,faces):
    sx,y,z=(v[faces].mean(axis=1)*1000).T
    x=abs(sx)
    g=np.zeros(len(y),dtype=np.int16)
    arm=(x>214)&(y>-240) | ((x>145)&(y>315)&(y<507)&(abs(z)<(x-118)*1.03))
    torso=(~arm)&(y>36)&(y<562)
    front=torso&(z>0)
    back=torso&~front
    g[front]=7
    g[front&(x<75)&(y<304)]=6
    g[front&(y>293+.0028*(x-73)**2)&(y<453-.0016*(x-64)**2)&(z>28)]=1
    g[back]=9
    g[back&(x<52)&(y<276)]=10
    g[back&(x<.76*(y-229))]=8
    g[torso&(y>449)&(x<62)&(z>0) | (torso&(y>506)&(x<55))]=15
    g[front&(y>450)&(x>61)]=0
    g[arm&(y>-56)]=5
    g[arm&(y>160)]=4
    g[arm&(y>160)&(z>8)]=3
    g[arm&(y>354-.29*(x-208))]=2
    leg=(~arm)&(y<36)
    g[leg&(z<-31)&(y>-116)]=11
    g[leg&(y<-87)&(y>-399)&(z>=-15)]=12
    g[leg&(y<-110)&(y>-408)&(z<-15)]=13
    g[leg&(y<-89)&(y>-312)&(x<65+.095*(y+186))&(z>-66)]=16
    g[leg&(y<-425)&(y>-761)]=14
    return np.where(g,2*g-(sx>0),0)

def add_explorer(gltf,buf):
    a=gltf['accessors']
    def read(index,dtype,count):
        view=gltf['bufferViews'][a[index]['bufferView']]
        return np.frombuffer(buf,dtype,offset=view['byteOffset'],count=count*a[index]['count']).reshape(-1,count)
    original=gltf['meshes'][0]['primitives'][0]
    attrs=original['attributes']
    v=read(attrs['POSITION'],'<f4',3)
    faces=read(original['indices'],'<u2',1).reshape(-1,3)
    sculpt_kit(v)
    # Fair the skull and the folds around the sides of the mouth.
    weight=(.6*smooth(v[:,1],.682,.719)+.28*smooth(v[:,1],.54,.57)*
            (1-smooth(v[:,1],.604,.629))*smooth(abs(v[:,0]),.012,.035))
    i,j=faces.ravel(),np.roll(faces,1,axis=1).ravel()
    degree=np.maximum(1,np.bincount(i))
    for _ in range(4):
        means=np.stack([np.bincount(i,weights=t[j])/degree for t in v.T],1)
        v+=(means-v)*weight[:,None]
    a[attrs['POSITION']].update(min=v.min(0).tolist(),max=v.max(0).tolist())
    normal=read(attrs['NORMAL'],'<f4',3)
    normal[:]=0
    n=np.cross(v[faces[:,1]]-v[faces[:,0]],v[faces[:,2]]-v[faces[:,0]])
    for j in range(3):np.add.at(normal,faces[:,j],n)
    normal/=np.maximum(1e-12,np.linalg.norm(normal,axis=1,keepdims=True))
    panel=panels(v,faces)
    faces[:]=faces[np.argsort(panel,kind='stable')]
    attrs={k:attrs[k] for k in ['POSITION','NORMAL','JOINTS_0','WEIGHTS_0']}
    gltf['scenes'][0]['name']='Movement studio'
    scene={'name':'Muscle explorer','nodes':[0]}
    gltf['scenes'].append(scene)
    for title,rgb in [('Matte graphite',[.156,.162,.181]),('Chest • lime',[.392,.716,.06])]:
        gltf['materials'].append(dict(name=title,pbrMetallicRoughness=dict(baseColorFactor=rgb+[1],metallicFactor=0,roughnessFactor=.78)))
    offset=0
    for i,count in enumerate(np.bincount(panel,minlength=33).tolist()):
        assert count>0
        base,group=parts[(i-1)//2] if i else ('Suit, head and extremities','')
        name=base+('.L' if i%2 else '.R') if i else base
        accessor={**a[original['indices']],'count':count*3,'byteOffset':offset}
        offset+=count*6
        scene['nodes'].append(len(gltf['nodes']))
        gltf['nodes'].append(dict(name=name,mesh=len(gltf['meshes']),skin=0))
        primitive=dict(attributes=attrs,material=2 if group=='Chest' else 1,indices=len(a))
        gltf['meshes'].append(dict(name=name,extras=dict(group=group),primitives=[primitive]))
        a.append(accessor)
    assert offset==faces.nbytes
