# Adapt CC0 MakeHuman topology to the GymFlow motion library.
import numpy as np
import hashlib

def unit(a):return a/np.linalg.norm(a)
def curve(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)

def fitted_mesh(root):
    data=(root/'tools/flow-base.obj').read_bytes()
    assert hashlib.sha256(data).hexdigest()=='8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c'
    vertices=[];faces=[];body=False
    for l in data.decode().splitlines():
        if l.startswith('v '):vertices.append([float(x) for x in l.split()[1:4]])
        if l.startswith('g '):
            if body:break
            body=l=='g body'
        if body and l.startswith('f '):faces.append([int(x.split('/')[0])-1 for x in l.split()[1:]])
    q=np.asarray(faces);p=np.asarray(vertices)[:q.max()+1]
    # Split the quad cage once. Average only the new edge and face patches.
    n=len(p);edge=np.stack((q,np.roll(q,-1,axis=1)),axis=2).reshape(-1,2)
    edges,ids=np.unique(np.sort(edge,axis=1),axis=0,return_inverse=True)
    mids=ids.reshape(-1,4)+n
    centers=np.arange(len(q))[:,None]+n+len(edges)
    p=np.vstack((p,p[edges].mean(1),p[q].mean(1)))
    a,b,c,d=np.broadcast_arrays(q,mids,centers,np.roll(mids,1,axis=1))
    faces=np.vstack((np.stack((a,b,c),2).reshape(-1,3),np.stack((a,c,d),2).reshape(-1,3)))
    x,y,z=p.T;side=np.sign(x);u=abs(x)
    lerp=lambda knots:np.interp(y,*zip(*knots))
    # Fitted training suit. Linearize the waist, hips, and the closed trainer soles.
    Y=lerp([(-8.18,-.898),(-7.45,-.82),(-3.695,-.411),(.49,0),(1.86,.135),(4.32,.32),(5.24,.425),(6.19,.548),(8.5,.793)])
    X=u*lerp([(-8,.103),(-1,.102),(1.3,.092),(3.4,.116),(5,.111),(6.15,.098)])
    X-=lerp([(-8,.111),(-7.45,.109),(-3.7,.049),(-1,.021),(.2,0)])*np.minimum(1,u/.63)
    Z=(z-lerp([(-8,.01),(-3.7,.09),(-.6,.24),(1.6,.38),(3.7,.49),(5.25,.21),(6.15,.43),(8,.54)]))*.105
    Z+=.012*np.exp(-((y-3.98)/.5)**2)*curve(z,.85,1.35)
    # Retarget the bent arm into the neutral bind pose in two local frames.
    P=np.stack((u,y,z),1)
    sh=np.array([1.677,5.246,.146]);el=np.array([3.129,3.493,.132]);wr=np.array([4.312,2.452,1.757])
    def limb(a,b,A,B,width):
        f=unit(b-a);r=unit(np.cross([0,0,1],f));w=np.cross(f,r)
        g=unit(np.subtract(B,A));h=unit(np.cross([0,0,1],g));k=np.cross(g,h)
        return A+((P-a)@f/np.linalg.norm(b-a))[:,None]*np.subtract(B,A)+width*(((P-a)@r)[:,None]*h+((P-a)@w)[:,None]*k)
    A=[.196,.424,0];B=[.333,.167,.012];C=[.44,-.073,.045]
    upper=limb(sh,el,A,B,.105)
    lower=limb(el,wr,B,C,.093)
    blend=curve((P-el)@unit(wr-sh),-.42,.45)[:,None]
    arm=upper*(1-blend)+lower*blend
    hand=limb(wr,np.array([4.78,1.3,3.01]),C,[.458,-.199,.061],.084)
    mix=curve((P-wr)@unit(wr-el),-.33,.25)[:,None]
    arm=arm*(1-mix)+hand*mix
    weight=curve(u,1.31,2.26)*curve(y,.78,1.15)*curve(6-y,0,.58)
    weight[(u>1.99)&(y<4.15)&(y>1)]=1
    v=np.stack((X,Y,Z),1)*(1-weight[:,None])+arm*weight[:,None]
    v[:,0]*=side
    # Smooth compression kit and footwear, keeping the detailed face and hands.
    zone=(1-curve(y,5.4,6.1))*(1-curve(u,3.45,4.1))
    zone*=.28+.72*(1-curve(y,.3,2.0))
    i,j=faces[:,0],faces[:,1]
    i,j=faces.ravel(),np.roll(faces,1,axis=1).ravel()
    for _ in range(7):
        avg=np.array([np.bincount(i,weights=t[j])/np.bincount(i) for t in v.T]).T
        v+=(avg-v)*zone[:,None]*.56
    # The front panel follows the rib cage and sternum under tension.
    side=np.abs(v[:,0]);h=v[:,1]
    z=v[:,2]
    chest=curve(h,.15,.255)*(1-curve(h,.39,.46))*(1-curve(side,.123,.174))*curve(z,.011,.071)
    surface=.104+.012*np.exp(-((side-.074)/.073)**2-((h-.35)/.06)**2)-.01*(side/.15)**2
    z+=(surface-z)*chest
    z-=.016*curve(z,.02,.09)*np.exp(-((h-.225)/.105)**2)*(1-curve(side,.12,.16))
    v[:,1]=np.maximum(-.898,v[:,1])
    # Taper the elbow, broaden the deltoid cap, soften the elbow blend.
    sx=np.sign(v[:,0]);ax=np.abs(v[:,0])
    scale=1+.09*curve(v[:,1],.14,.27)*(1-curve(v[:,1],.445,.5))
    v[:,0]+=sx*(scale-1)*curve(ax,.16,.25)*.11
    return v,faces
