# Montador del tráiler: lee los fotogramas grabados, los encuadra y les pone efectos y textos.
import numpy as np, os, sys, json, subprocess, math, functools
from PIL import Image, ImageDraw, ImageFont, ImageFilter
ROOT=os.environ.get('TRAILER_DIR','.')
W,H=1920,1080; FPS=30
from edl import CLIPS, TEXTS, FX, DUR, BARS
@functools.lru_cache(maxsize=256)
def load(src,i):
    d=f'{ROOT}/rec/{src}'; n=len(os.listdir(d))
    i=max(0,min(n-1,i))
    return Image.open(f'{d}/{i:04d}.png').convert('RGB')
def nframes(src): return len(os.listdir(f'{ROOT}/rec/{src}'))
def ease(k): return k*k*(3-2*k)
def lerp(a,b,k): return a+(b-a)*k
def render_clip(c,t,shake=(0,0),punch=1.0):
    k=(t-c['t0'])/max(1e-6,c['t1']-c['t0']); k=min(1,max(0,k))
    fi=c.get('f0',0)+int((t-c['t0'])*FPS*c.get('speed',1.0))
    img=load(c['src'],fi); sw,sh=img.size
    a=c.get('a',(0.5,0.5,1.0)); b=c.get('b',a)
    kk=ease(k) if c.get('ease',True) else k
    cx,cy,s=lerp(a[0],b[0],kk),lerp(a[1],b[1],kk),lerp(a[2],b[2],kk)
    s=s/punch
    cw=sw*s; ch=cw*H/W
    if ch>sh: ch=sh; cw=ch*W/H
    x0=cx*sw-cw/2+shake[0]*cw/W; y0=cy*sh-ch/2+shake[1]*ch/H
    x0=min(max(0,x0),sw-cw); y0=min(max(0,y0),sh-ch)
    # escalado «nítido»: entero al vecino y luego suave al tamaño final
    box=(int(x0),int(y0),int(math.ceil(x0+cw)),int(math.ceil(y0+ch)))
    crop=img.crop(box)
    m=max(1,int(math.ceil(W/crop.size[0])))
    big=crop.resize((crop.size[0]*m,crop.size[1]*m),Image.NEAREST)
    fx0=(x0-box[0])*m; fy0=(y0-box[1])*m
    out=big.resize((W,H),Image.BILINEAR,box=(fx0,fy0,fx0+cw*m,fy0+ch*m))
    arr=np.asarray(out).astype(np.float32)/255
    g=c.get('grade')
    if g: arr=grade(arr,g)
    return arr
def grade(a,g):
    if 'exp' in g: a=a*g['exp']
    if 'desat' in g:
        l=a.mean(axis=2,keepdims=True); a=l+(a-l)*(1-g['desat'])
    if 'tint' in g: a=a*np.array(g['tint'],dtype=np.float32)
    if 'blur' in g:
        im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(g['blur'])); a=np.asarray(im).astype(np.float32)/255
    return a
# --- textos ---
FONTS={'pix':f'{ROOT}/fonts/pixelify700.ttf','silk':f'{ROOT}/fonts/silk700.ttf','silk4':f'{ROOT}/fonts/silk400.ttf','jersey':f'{ROOT}/fonts/jersey.ttf','ale':f'{ROOT}/fonts/alegreya800.ttf'}
@functools.lru_cache(maxsize=64)
def text_layer(txt,font,size,color,track,glow,stroke):
    f=ImageFont.truetype(FONTS[font],size)
    widths=[f.getlength(ch) for ch in txt]
    tw=int(sum(widths)+track*(len(txt)-1))+40; asc,desc=f.getmetrics(); th=asc+desc+40
    im=Image.new('RGBA',(tw+80,th+80),(0,0,0,0)); d=ImageDraw.Draw(im)
    x=60
    for ch,w in zip(txt,widths):
        d.text((x,60),ch,font=f,fill=color,stroke_width=stroke,stroke_fill=(10,6,14,255)); x+=w+track
    if glow:
        gl=im.split()[3].filter(ImageFilter.GaussianBlur(glow))
        base=Image.new('RGBA',im.size,glow_color(color)+(0,)); base.putalpha(gl.point(lambda v:min(255,int(v*1.6))))
        base.alpha_composite(im); im=base
    return np.asarray(im).astype(np.float32)/255
def glow_color(c): return (min(255,c[0]),int(c[1]*0.55),int(c[2]*0.2))
def over(dst,layer,cx,cy,scale=1.0,alpha=1.0):
    if scale!=1.0:
        h,w=layer.shape[:2]; im=Image.fromarray((layer*255).astype(np.uint8),'RGBA').resize((max(1,int(w*scale)),max(1,int(h*scale))),Image.BILINEAR)
        layer=np.asarray(im).astype(np.float32)/255
    h,w=layer.shape[:2]; x0=int(cx-w/2); y0=int(cy-h/2)
    xa,ya=max(0,x0),max(0,y0); xb,yb=min(W,x0+w),min(H,y0+h)
    if xb<=xa or yb<=ya: return
    L=layer[ya-y0:yb-y0, xa-x0:xb-x0]; al=L[...,3:4]*alpha
    dst[ya:yb,xa:xb]=dst[ya:yb,xa:xb]*(1-al)+L[...,:3]*al
def draw_text(frame,T,t):
    k=t-T['t0']; d=T['t1']-T['t0']
    st=T.get('style','story')
    if st=='slam':
        sc=1.0+0.9*max(0,1-k/0.12)**2; a=min(1,k/0.05)*min(1,(d-k)/0.12)
        sc*=1+0.04*k
        lay=text_layer(T['txt'],'silk',T.get('size',120),(255,255,255,255),T.get('track',10),14,0)
        over(frame,lay,W/2+T.get('dx',0),H/2+T.get('dy',0),sc,a)
    elif st=='story':
        a=min(1,k/0.25)*min(1,max(0,(d-k)/0.3)); sc=1+0.03*k/d
        lay=text_layer(T['txt'],'pix',int(T.get('size',64)*1.25),(240,232,220,255),T.get('track',8),0,4)
        over(frame,lay,W/2,H/2+T.get('dy',0),sc,a)
    elif st=='boss':
        # rótulo de jefe: entra de lado, abajo a la izquierda
        e=1-max(0,1-k/0.18)**3; a=min(1,k/0.06)*min(1,max(0,(d-k)/0.15))
        sub=text_layer(T.get('sub','BOSS'),'silk4',38,(255,176,46,255),8,0,0)
        lay=text_layer(T['txt'],'pix',T.get('size',86),(255,255,255,255),4,0,4)
        x=170+lay.shape[1]/2-60*(1-e)*-1-80*(1-e); y=H-250
        over(frame,sub,170+sub.shape[1]/2-60,y-78,1,a)
        over(frame,lay,x-60,y,1,a)
        frame[int(y+62):int(y+69), 110:int(110+(lay.shape[1]-60)*e)]=frame[int(y+62):int(y+69),110:int(110+(lay.shape[1]-60)*e)]*(1-a)+np.array([1,0.69,0.18])*a
    elif st=='logo':
        a=min(1,k/0.08)*min(1,max(0,(d-k)/0.6)); sc=1.12-0.12*(1-math.exp(-k*2.2))
        lay=text_layer(T['txt'],'pix',T.get('size',150),(255,196,64,255),T.get('track',6),24,6)
        over(frame,lay,W/2,H/2+T.get('dy',0),sc,a)
    elif st=='small':
        a=min(1,k/0.3)*min(1,max(0,(d-k)/0.4))
        lay=text_layer(T['txt'],'silk4',T.get('size',34),T.get('color',(235,225,210,255)),T.get('track',10),0,0)
        over(frame,lay,W/2,H/2+T.get('dy',0),1,a)
# --- bucle ---
def hit_env(t,times,dur):
    v=0
    for h in times:
        if 0<=t-h<dur: v=max(v,1-(t-h)/dur)
    return v
rng=np.random.default_rng(3)
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
vig=1-0.55*(((xx-W/2)/(W*0.62))**2+((yy-H/2)/(H*0.7))**2); vig=np.clip(vig,0.25,1)[...,None]
grain_bank=[(rng.standard_normal((H//2,W//2,1))*0.016).astype(np.float32) for _ in range(8)]
def main(out, t_from=0, t_to=None, step=1):
    t_to=t_to or DUR
    ff=subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',f'{ROOT}/music.wav','-ss',str(t_from),
        '-map','0:v','-map','1:a','-c:v','libx264','-preset','slow','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k','-shortest','-movflags','+faststart',out],stdin=subprocess.PIPE) if out.endswith('.mp4') else None
    n0=int(t_from*FPS); n1=int(t_to*FPS)
    for n in range(n0,n1,step):
        t=n/FPS
        fl=hit_env(t,FX['flash'],0.16); sh=hit_env(t,FX['shake'],0.35); ca=hit_env(t,FX['chroma'],0.2); pu=hit_env(t,FX['punch'],0.25)
        shake=(rng.uniform(-1,1)*28*sh**1.5, rng.uniform(-1,1)*20*sh**1.5)
        frame=np.zeros((H,W,3),np.float32)
        act=[c for c in CLIPS if c['t0']<=t<c['t1']]
        for c in act:
            img=render_clip(c,t,shake,1+0.07*pu)
            fa=c.get('fade_in',0); fo=c.get('fade_out',0); a=1.0
            if fa: a=min(a,(t-c['t0'])/fa)
            if fo: a=min(a,(c['t1']-t)/fo)
            frame=frame*(1-a)+img*a if c.get('blend',True) else img
        # aberración cromática
        if ca>0.02:
            d=int(14*ca); frame[...,0]=np.roll(frame[...,0],d,axis=1); frame[...,2]=np.roll(frame[...,2],-d,axis=1)
        # contraste y gradación general
        frame=np.clip((frame-0.5)*1.08+0.5+0.0,0,1)
        frame=frame*vig
        for T in TEXTS:
            if T['t0']<=t<T['t1']: draw_text(frame,T,t)
        if fl>0: frame=frame+(1-frame)*fl**1.3*0.9
        for (a,b,c0) in FX.get('black',[]):
            if a<=t<b: frame*=0
        # grano
        g=grain_bank[n%8]; frame=frame+np.repeat(np.repeat(g,2,0),2,1)
        # bandas de cine
        lb=FX['letterbox'](t)
        if lb>0: frame[:lb]=0; frame[H-lb:]=0
        f8=(np.clip(frame,0,1)*255).astype(np.uint8)
        if ff: ff.stdin.write(f8.tobytes())
        else: Image.fromarray(f8).save(f'{out}/{n:05d}.jpg',quality=88)
    if ff: ff.stdin.close(); ff.wait()
if __name__=='__main__':
    out=sys.argv[1]; a=float(sys.argv[2]) if len(sys.argv)>2 else 0; b=float(sys.argv[3]) if len(sys.argv)>3 else None; st=int(sys.argv[4]) if len(sys.argv)>4 else 1
    if not out.endswith('.mp4'): os.makedirs(out,exist_ok=True)
    main(out,a,b,st)
