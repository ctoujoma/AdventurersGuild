# Música del tráiler: sintetizada con numpy (sin muestras externas). 120 BPM, re menor.
import numpy as np, scipy.signal as sg, wave, sys
SR=48000; DUR=61.0; N=int(SR*DUR)
B=0.5  # pulso (s)
L=np.zeros(N); R=np.zeros(N)
rng=np.random.default_rng(7)
def t_(d): return np.arange(int(d*SR))/SR
def add(sig,at,gain=1.0,pan=0.0):
    i=int(at*SR); n=min(sig.shape[-1],N-i)
    if n<=0: return
    l=np.cos((pan+1)*np.pi/4); r=np.sin((pan+1)*np.pi/4)
    if sig.ndim==2:
        L[i:i+n]+=sig[0,:n]*gain; R[i:i+n]+=sig[1,:n]*gain
    else:
        L[i:i+n]+=sig[:n]*gain*l*1.414; R[i:i+n]+=sig[:n]*gain*r*1.414
def hz(n): return 440*2**((n-69)/12)
def lp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sg.sosfilt(sg.butter(o,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sg.sosfilt(sg.butter(o,[a,b],'band',fs=SR,output='sos'),x)
def saw(f,t,ph=0): return 2*((f*t+ph)%1)-1
def env(t,a,d): return np.minimum(1,t/max(a,1e-4))*np.exp(-np.maximum(0,t-a)/d)
IR=None
def reverb(x,size=2.5,mix=0.35):
    global IR
    n=int(size*SR); tt=np.arange(n)/SR
    irl=rng.standard_normal(n)*np.exp(-tt*6.9/size); irr=rng.standard_normal(n)*np.exp(-tt*6.9/size)
    irl=lp(irl,6000); irr=lp(irr,6000)
    wl=sg.fftconvolve(x,irl)[:len(x)]; wr=sg.fftconvolve(x,irr)[:len(x)]
    s=np.max(np.abs(wl))+1e-9; k=np.max(np.abs(x))/s
    return np.stack([x*(1-mix)+wl*k*mix, x*(1-mix)+wr*k*mix])
def pad(x,sec): return np.concatenate([x,np.zeros(int(sec*SR))])

# --- instrumentos ---
def kick(big=1.0):
    t=t_(0.9); f=45+110*np.exp(-t*28); ph=2*np.pi*np.cumsum(f)/SR
    s=np.sin(ph)*env(t,0.002,0.28*big)+0.5*np.tanh(3*np.sin(ph))*env(t,0.001,0.05)
    s+=lp(rng.standard_normal(len(t)),3000)*env(t,0.0005,0.006)*0.6
    return np.tanh(s*1.6)
def taiko():
    t=t_(2.0); f=55+70*np.exp(-t*18); ph=2*np.pi*np.cumsum(f)/SR
    s=np.sin(ph)*env(t,0.003,0.45)+bp(rng.standard_normal(len(t)),80,900)*env(t,0.001,0.06)*1.2
    return reverb(np.tanh(s*1.4),2.2,0.3)
def snare():
    t=t_(0.6); n=bp(rng.standard_normal(len(t)),1200,9000)*env(t,0.001,0.12)
    tone=np.sin(2*np.pi*190*t)*env(t,0.001,0.05)
    return reverb(np.tanh((n+tone*0.8)*1.5),1.4,0.25)
def hat(o=False):
    t=t_(0.3); return hp(rng.standard_normal(len(t)),7000)*env(t,0.0005,0.09 if o else 0.025)
def braam(root=38,dur=3.2,bright=1.0):
    t=t_(dur+1.5); s=np.zeros(len(t))
    for n,g in [(root,1),(root+12,0.7),(root+7,0.5),(root+19,0.25),(root-12,0.8)]:
        for d in (-0.12,0.0,0.11):
            s+=g*saw(hz(n)*2**(d/12),t,rng.random())
    e=np.minimum(1,t/0.04)*np.exp(-t/(dur*0.55))
    # filtro que se abre y se cierra por tramos
    out=np.zeros_like(s); seg=2048
    for i in range(0,len(s),seg):
        tt=i/SR; fc=180+bright*2200*np.exp(-tt/0.9)+400*np.exp(-tt/3)
        out[i:i+seg]=lp(s[max(0,i-4096):i+seg],min(fc,20000),2)[-len(s[i:i+seg]):]
    x=np.tanh(out*e*0.7)*0.9
    x+=np.sin(2*np.pi*hz(root-12)*t)*e*0.9
    return reverb(x,3.5,0.35)
def impact(size=1.0):
    t=t_(5.0); f=28+70*np.exp(-t*9); ph=2*np.pi*np.cumsum(f)/SR
    boom=np.sin(ph)*env(t,0.003,1.1*size)
    crack=lp(rng.standard_normal(len(t)),5000)*env(t,0.0005,0.09)
    metal=sum(np.sin(2*np.pi*fq*t)*env(t,0.001,0.6) for fq in (523,787,1123,1701))*0.08
    x=np.tanh((boom*1.4+crack*0.9+metal)*1.3)
    return reverb(x,4.0,0.4)
def riser(d):
    t=t_(d); k=t/d
    n=rng.standard_normal(len(t)); out=np.zeros_like(n); seg=1024
    for i in range(0,len(n),seg):
        fc=300+9000*(i/len(n))**2.2
        out[i:i+seg]=bp(n[max(0,i-2048):i+seg],fc*0.6,min(fc*1.4,23000),1)[-len(n[i:i+seg]):]
    tone=saw(110*2**(k*3)*1.0,t)*0.15+saw(110*2**(k*3)*1.006,t)*0.15
    return reverb((out*1.2+lp(tone,4000))*k**2.0,1.5,0.3)
def whoosh_rev(d=1.5):
    x=reverb(np.pad(hp(rng.standard_normal(int(0.05*SR)),400),(0,int(d*SR))),d,0.9)
    return x[:, ::-1]*0.8
def tick():
    t=t_(0.08); return hp(rng.standard_normal(len(t)),3000)*env(t,0.0003,0.008)+np.sin(2*np.pi*3200*t)*env(t,0.0003,0.01)*0.4
def heart():
    t=t_(0.8); return np.sin(2*np.pi*(40+30*np.exp(-t*20))*t)*env(t,0.005,0.12)
def pluck(n,d=0.22,cut=1800):
    t=t_(d+0.1); s=saw(hz(n),t)+saw(hz(n)*1.005,t,0.3)
    return np.tanh(lp(s,cut)*env(t,0.002,d*0.45)*1.2)
def bell(n,d=6):
    t=t_(d); m=np.sin(2*np.pi*hz(n)*3.5*t)*3*np.exp(-t*1.2)
    s=np.sin(2*np.pi*hz(n)*t+m)*env(t,0.002,1.8)
    return reverb(s*0.6,4,0.5)
def drone(d,root=26):
    t=t_(d); s=np.zeros(len(t))
    for n,g in [(root,1),(root+7,0.5),(root+12,0.6),(root+24,0.15)]:
        s+=g*(saw(hz(n),t,rng.random())+saw(hz(n)*1.003,t,rng.random()))
    lfo=600+400*np.sin(2*np.pi*0.15*t)
    x=lp(s,500)*0.25*np.minimum(1,t/2)*np.minimum(1,(d-t)/1.0)
    return reverb(x,3,0.4)
def choir(notes,d):
    t=t_(d); s=np.zeros(len(t))
    for n in notes:
        for dd in (-0.15,0,0.15):
            f=hz(n)*2**(dd/12)*(1+0.004*np.sin(2*np.pi*5*t+rng.random()*6))
            s+=np.sin(2*np.pi*np.cumsum(f)/SR)+0.3*np.sin(4*np.pi*np.cumsum(f)/SR)
    s=bp(s,200,2500)*np.minimum(1,t/1.5)*np.minimum(1,np.maximum(0,(d-t))/1.2)
    return reverb(s*0.12,4,0.6)

# --- partitura (segundos) ---
import json
TL=json.load(open(sys.argv[1]))
H=TL['hits']
# A: intro 0–7.5
add(drone(23,26),0,0.9)
add(choir([50,57,62],15),0.0,0.8)
for i in range(15): add(tick(),i*B,0.35,0.6 if i%2 else -0.6)
for i in range(0,15,2): add(heart(),i*B,0.9); add(heart(),i*B+0.18,0.6)
for h in TL['intro_hits']: add(impact(1.0),h,1.8); add(braam(38,2.6,0.6),h,1.1)
for h in TL['teases']: add(impact(0.45),h,0.9); add(snare(),h,0.5)
# B: 7.5–15 ostinato
ost=[50,50,62,50, 50,57,50,53, 50,50,62,50, 52,53,57,53]
def ostin(a,b,cut0,cut1,vol):
    i=0; t=a
    while t<b-1e-6:
        k=(t-a)/(b-a); n=ost[i%16]
        if t>=TL['drop2'] and t<TL['logo']: n+=0
        add(pluck(n-12,0.2,cut0+(cut1-cut0)*k),t,vol,-0.3+0.6*(i%2)); 
        add(pluck(n,0.18,cut0+(cut1-cut0)*k),t,vol*0.45,0.3-0.6*(i%2))
        i+=1; t+=B/4
ostin(7.5,22.0,500,3500,0.55)
for i in range(16): 
    if i%4==0: add(taiko(),7.5+i*B,0.7)
for i in range(16): add(kick(0.7),15+i*B,0.6)
for i in range(16): add(taiko(),15+i*B,0.35 if i%2 else 0.55)
add(riser(7.0),15.0,0.8)
add(whoosh_rev(1.4),TL['drop1']-1.4,0.9)
add(choir([50,53,57],8),15,0.9)
# D: drop 1 22.5–37.5
D1=TL['drop1']; br=TL['breakdown']
add(impact(1.3),D1,1.0); 
def groove(a,b,dense=False):
    i=0; t=a
    while t<b-1e-6:
        st=i%8
        add(kick(),t,0.95)
        if st in (2,6): add(snare(),t,0.75)
        if dense and st in (3,7): add(kick(0.6),t+B/2,0.6)
        add(hat(),t+B/2,0.25,0.4); add(hat(),t+B/4,0.12,-0.4); add(hat(),t+3*B/4,0.12,0.2)
        if st%4==0: add(taiko(),t,0.7)
        i+=1; t+=B
groove(D1,br)
ostin(D1,br,2500,4500,0.5)
for k,bt in enumerate(np.arange(D1,br-0.01,4*B)):
    add(braam([38,41,36,33][k%4],1.8,1.0),bt,0.75)
for h in H: 
    if D1<=h<br: add(impact(0.6),h,0.35)
# E: breakdown 37.5–41
add(impact(1.6),br,0.6); add(choir([50,57,65],4.5),br,1.2)
add(bell(74),br+0.02,0.5); add(drone(4,26),br,0.8)
D2=TL['drop2']
add(riser(D2-br),br,0.9); add(whoosh_rev(1.2),D2-1.2,1.0)
for i in range(4): add(taiko(),D2-1.0+i*0.25,0.4+0.15*i)
# F: drop 2 41–52.5
add(impact(1.5),D2,1.0)
groove(D2,TL['logo'],dense=True)
ostin(D2,TL['logo'],3500,6000,0.55)
for k,bt in enumerate(np.arange(D2,TL['logo']-0.01,4*B)):
    add(braam([38,41,43,45,46,45][k%6],1.8,1.2),bt,0.8)
add(choir([62,65,69],TL['logo']-D2),D2,1.2)
add(riser(4.0),TL['logo']-4.0,0.9)
# redoble final
for i in range(16): add(snare(),TL['logo']-2.0+i*0.125,0.25+0.04*i)
# G: logo
LG=TL['logo']
add(impact(2.0),LG,1.2); add(braam(38,5.5,1.4),LG,1.0); add(braam(26,5.5,0.5),LG,0.7)
add(choir([50,57,62,66],7),LG,1.4); add(bell(74,7),LG+0.0,0.5); add(bell(81,7),LG+0.75,0.3)
add(impact(1.2),TL['sting'],0.8); add(bell(62,5),TL['sting'],0.6)
mix=np.stack([L,R])
tt=np.arange(N)/SR
pts=[(0,0.42),(7.4,0.45),(7.5,0.6),(15,0.62),(22.2,0.85),(22.3,0.0),(22.5,0.0),(22.5,1.0),(37.5,1.0),(37.6,0.75),(40.75,0.8),(40.85,0.0),(41.0,0.0),(41.0,1.05),(52.2,1.1),(52.3,0.0),(52.5,0.0),(52.5,1.2),(61,1.2)]
xs=[p[0] for p in pts]; ys=[p[1] for p in pts]
# np.interp con puntos repetidos: los saltos quedan como cortes secos
g=np.interp(tt,xs,ys)
mix=mix*g
# sidechain suave del pad por bombo no hace falta; compresión + limitador
mix=hp(mix,25)
peak=np.max(np.abs(mix)); mix=mix/peak*1.25
mix=np.tanh(mix)*0.95
fade=np.ones(N); fn=int(1.0*SR); fade[-fn:]=np.linspace(1,0,fn); mix*=fade
out=(mix.T*32767).astype(np.int16)
with wave.open(sys.argv[2],'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(out.tobytes())
print('ok')
