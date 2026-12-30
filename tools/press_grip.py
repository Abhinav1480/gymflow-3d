"""Closed grip variant for the hand bone. Author once in wrist-local mm, mirror at draw time."""
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

CENTER=68.
RADIUS=15.5
STEP=1.8
ORIGIN=np.array([-63.,-33.,-48.])

def shape():
    x,y,z=np.ogrid[-63:63:STEP,-33:110:STEP,-48:55:STEP]
    def union(a,b,k):
        return np.minimum(a,b)-np.maximum(k-abs(a-b),0)**2/(4*k)
    def pad(a,b,c,u,v,w):
        return (np.sqrt(((x-a)/u)**2+((y-b)/v)**2+((z-c)/w)**2)-1)*min(u,v,w)
    def path(knots):
        surface=999.
        for p,q in zip(knots,knots[1:]):
            dx,dy,dz,dr=np.subtract(q,p)
            u,v,w=x-p[0],y-p[1],z-p[2]
            t=np.clip((u*dx+v*dy+w*dz)/(dx*dx+dy*dy+dz*dz),0,1)
            dist=np.sqrt((u-dx*t)**2+(v-dy*t)**2+(w-dz*t)**2)-p[3]-t*dr
            surface=union(surface,dist,1.35)
        return surface
    # Heel, metacarpals, thenar pad and outside edge. The grip axis runs along X.
    palm=union(pad(0,0,0,26,27,21),pad(0,32,-8,39,39,20),11)
    palm=union(palm,pad(-19,28,5,21,31,18),8)
    palm=union(palm,pad(22,32,0,17,27,16),6)
    palm=union(palm,pad(0,56,-19,41,26,14),9)
    digits=[]
    # MCP, PIP and DIP bends on the far side, crown and near side of the shaft.
    for i,(a,rise,reach,r) in enumerate([(-30,0,0,9.8),(-9.7,1,3,10),(10,-.4,1,9.55),(28.8,-2,-6,8.75)]):
        finger=path([(a*.65,22,-20,8),(a*.93,50,-24,r),(a,66+rise,-24,r+.45),
                     (a,80+rise,-21,r),(a,90+rise,-9,r-.35),(a,92+rise,3,r+.12),
                     (a-.4,86+rise,16,r-.58),(a-.65,74,23,r-.5),
                     (a-.7,63-reach*.46,23,r-.94),(a-1,55-reach,18+min(reach*.5,0),r-1.2)])
        digits.append(finger)
    for f in digits:
        palm=union(palm,f,1.15+6.6*np.clip((75-y)/33,0,1)*np.clip(-z/18,0,1))
    # Opposing thumb, wrapping underneath before crossing the first two fingers.
    thumb=path([(-22,17,8,14),(-34,32,12,13),(-40,46,19,11.6),
                (-33,53,31,11),(-22,56,36,10.5),(-9,59,37,9.7)])
    palm=union(palm,thumb,1.15+7*np.clip((43-y)/16,0,1))
    # Carve the cylindrical contact surface through the combined grip.
    radius=np.hypot(y-CENTER,z)
    return np.maximum(gaussian_filter(palm,.38),RADIUS-radius)

def surface(field):
    # Surface nets. One shared vertex per intersected cell; average edge roots.
    dims=np.array(field.shape)-1
    corners=np.indices((2,2,2)).reshape(3,-1).T
    lo=np.full(dims,999.);hi=-lo
    for d in corners:
        f=field[tuple(slice(a,a+b) for a,b in zip(d,dims))]
        lo=np.minimum(lo,f);hi=np.maximum(hi,f)
    cells=np.argwhere((lo<0)&(hi>=0))
    ids=np.full(dims,-1);ids[tuple(cells.T)]=np.arange(len(cells))
    offsets=np.zeros_like(cells,dtype=float);count=np.zeros(len(cells))
    faces=[]
    for axis,e in enumerate(np.eye(3,dtype=int)):
        for d in corners[corners[:,axis]==0]:
            v=cells+d
            a=field[tuple(v.T)];b=field[tuple((v+e).T)]
            hit=(a<0)!=(b<0)
            offsets[hit]+=d+(a[hit]/(a[hit]-b[hit]))[:,None]*e
            count[hit]+=1
            if d.any():continue
            c=v[hit]
            p,q=np.roll(e,1),np.roll(e,2)
            quad=np.stack([ids[tuple(k.T)] for k in [c,c-p,c-p-q,c-q]],1)
            assert quad.min()>=0
            quad[a[hit]>=0]=quad[a[hit]>=0,::-1]
            faces.extend([quad[:,[0,1,2]],quad[:,[0,2,3]]])
    v=cells+offsets/count[:,None]
    f=np.concatenate(faces)
    pos=v*STEP+ORIGIN
    # Compensation for the chord of each triangle across the cylindrical hole.
    # Enforce clearance on the entire triangle, including between vertices.
    for _ in range(4):
        radial=pos[:,1:]-[CENTER,0]
        r=np.linalg.norm(radial,axis=1)
        center=radial[f].mean(1)
        unit=center/np.linalg.norm(center,axis=1)[:,None]
        proj=(radial[f]*unit[:,None,:]).sum(2)
        delta=np.zeros(len(r))
        np.maximum.at(delta,f.ravel(),np.maximum(0,RADIUS+.004-proj).ravel())
        pos[:,1:]+=radial*(delta/r)[:,None]
    assert proj.min()>=RADIUS-.0001
    assert np.sum(r<RADIUS+.12)>30
    norms=np.stack([map_coordinates(grad,v.T,order=1) for grad in np.gradient(gaussian_filter(field,.78))],1)
    norms/=np.maximum(1e-10,np.linalg.norm(norms,axis=1))[:,None]
    print('Grip vertices',len(v),'minimum triangle clearance (mm)',round(proj.min()-RADIUS,5))
    return pos*.001,norms,f

def add_grip(gltf,accessor):
    v,n,f=surface(shape())
    assert len(v)<65536
    attrs={'POSITION':accessor(v.astype('<f4'),5126,'VEC3',34962,bounds=True),
           'NORMAL':accessor(n.astype('<f4'),5126,'VEC3',34962)}
    primitive=dict(attributes=attrs,material=1,indices=accessor(f.ravel().astype('<u2'),5123,'SCALAR',34963))
    gltf['extras']['pressGrip']=dict(mesh=len(gltf['meshes']),radius=RADIUS*.001,handle=[0,CENTER*.001,0])
    gltf['nodes'].append(dict(name='Closed press grip',mesh=len(gltf['meshes'])))
    gltf['meshes'].append(dict(name='PressGrip',primitives=[primitive]))
    gltf['scenes'].append(dict(name='Hand pose library',nodes=[len(gltf['nodes'])-1]))
