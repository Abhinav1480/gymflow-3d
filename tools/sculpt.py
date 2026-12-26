"""Shape the connected training suit in bind space. Values are rig coordinates."""
import numpy as np
from fit_studio import curve

def sculpt(v,ring,degree):
    x,y,z=v.T.copy()
    a=np.abs(x)
    sign=np.sign(x)
    def bell(t,center,width):return np.exp(-((t-center)/width)**2)
    def profile(*pairs):return np.interp(y,*zip(*pairs))
    # Work across (rather than along) each arm, retaining the elbow and grip pivots.
    limb=curve(a,.155,.205)*curve(y+2*np.maximum(0,a-.20),.065,.195)
    arm_axis=profile((-.073,.435),(.02,.396),(.14,.343),(.20,.316),(.31,.259),(.42,.20))
    depth=profile((-.073,.044),(.09,.023),(.25,.008),(.4,-.004))
    biceps=bell(y,.269,.071)
    cap=bell(y,.414,.064)
    forearm=bell(y,.098,.075)
    cuff=curve(y,-.105,-.045)
    r=limb*cuff
    dx=(a-arm_axis)*(.12+.21*biceps+.30*forearm+.09*cap)
    dz=(z-depth)*(.22+.42*biceps+.50*forearm+.17*cap)
    a+=r*(dx+-.002*cap)
    z+=r*(dz+.006*curve(z,.015,.052)*biceps)
    # Traps rise to the nape. Widen the upper rib cage, taper to the obliques.
    torso=(1-limb)*curve(y,-.01,.20)
    a*=1+torso*(.084*bell(y,.32,.124)+.095*bell(y,.526,.056))
    z+=torso*(.022*bell(y,.35,.125)*curve(z,.02,.096)-.019*bell(y,.36,.145)*curve(-z,.021,.071))
    front=torso*curve(z,.02,.083)
    rear=torso*curve(-z,.02,.068)
    d=(a-.089)/.089
    h=(y-.376+.24*(a-.075)**2/.1)/.075
    z+=front*(.022*bell(d,0,.91)*bell(h,0,.95)-.010*bell(a,0,.012)*bell(y,.373,.096))
    z-=front*.008*bell(y,.311-.06*bell(a,.074,.061)*.15,.013)*bell(a,.085,.08)
    z+=front*.007*bell(y,.459-.095*a,.010)*bell(a,.093,.069)
    for level,width in [(.274,.021),(.229,.029),(.165,.033),(.084,.053)]:
        z+=.011*curve(z,.04,.078)*bell(y,level-.15*a,width)*bell(a,.042,.035)
    z-=.005*curve(z,.04,.078)*bell(a,0,.011)*bell(y,.193,.136)
    z-=rear*(.014*bell(a,.093,.052)*bell(y,.375,.069)+.012*bell(a,.041,.03)*bell(y,.275,.148)-.012*bell(a,0,.014))
    z+=.008*bell(y,.07,.1)*curve(-z,.03,.10)
    # Thigh sweep, tear drop above the knee, paired calf heads and shin.
    leg=(1-limb)*(1-curve(y,-.12,.04))*curve(y,-.829,-.717)
    thigh=bell(y,-.189,.149)
    knee=bell(y,-.399,.05)
    calf=bell(y,-.56,.104)
    axis=profile((-.76,.123),(-.52,.122),(-.38,.109),(-.10,.096))
    width=.22*thigh+.12*knee+.24*calf+.065
    a+=leg*((a-axis)*width+.003*calf+.004*bell(y,-.168,.09))
    z+=leg*((z-.012)*(.18*thigh+.16*calf+.052)+
        curve(z,.025,.063)*(.011*bell(a,.111,.027)*thigh+.014*bell(a,.078,.023)*bell(y,-.32,.061)+.008*knee)
        -curve(-z,.01,.041)*(.015*calf+.009*thigh))
    # Head and facial planes. Leave the sockets registered to the articulated eyes.
    head=curve(y,.54,.606)
    jaw=bell(y,.596,.042)*curve(z,-.039,.056)
    a*=1+.062*jaw+.012*head
    z+=head*(.009*bell(y,.678,.012)*bell(a,.034,.029)*curve(z,.045,.077)
             +.003*bell(y,.639,.017)*bell(a,.047,.02)*curve(z,.036,.068)
             -.007*bell(y,.604,.016)*curve(z,.063,.105))
    # Fit the face to a shorter cranium. Lift shoulder caps and knee contours.
    y+=.024*bell(y,.47,.108)*curve(y,.335,.445)+.026*bell(y,.493,.053)*bell(a,.095,.061)
    y-=.026*curve(y,.590,.804)
    y+=.021*bell(y,-.404,.211)*(1-limb)
    v[:]=np.column_stack((a*sign,y,z))
    # Relax the subdivided quads without erasing the mouth or fingertips.
    blend=(1-curve(y,.542,.59))*(1-limb*(1-curve(y,-.072,.024)))*curve(y,-.82,-.72)
    for _ in range(4):
        v+=(ring@v/degree-v)*(.51*blend[:,None])
