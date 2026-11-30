# Semilla del clérigo para el taller (c1-…): marcos 36x32, mano y cabeza automáticas. Sale de mago2_semilla.py.
import json, os, sys, math
S=os.environ['S']; sys.path.insert(0,S)
import anclas3; anclas3.SKIN={'#985740','#c07254'}
ROPA={'#a3b0b8','#cdd6da','#dae2e6','#89959d'}
CH='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
D=json.load(open(f'{S}/clerigo1.json'))
def cen(p): return sum(a for a,_ in p)/len(p), sum(b for _,b in p)/len(p)
def hang(g):
    hx,hy=cen(anclas3.comps(g)[0]); t=[(x,y) for y,r in enumerate(g) for x,c in enumerate(r) if c in ROPA]; tx,ty=cen(t)
    return math.degrees(math.atan2(hx-tx, ty-hy)), hx, hy
base,qx,qy=hang(D['quieto'][0]); qh=anclas3.info(D['quieto'][0])['head']; OFF=(qh[0]+4-qx, qh[1]+3.5-qy)
W,H=36,32; n=400; ws=[]
for k in ('quieto','andar','ataque','herido','caida','celebrar'):
    for i,g in enumerate(D[k]):
        h,w=len(g),len(g[0]); inf=anclas3.info(g)
        a,hx,hy=hang(g); a-=base; ang=-90 if h<16 else (0 if abs(a)<10 else int(round(a/15)*15))
        if ang==0: ax,ay=inf['head'][0]+4, inf['head'][1]+3.5
        else: r=math.radians(ang); ax=hx+OFF[0]*math.cos(r)-OFF[1]*math.sin(r); ay=hy+OFF[0]*math.sin(r)+OFF[1]*math.cos(r)
        xs=[x for rr in g[-3:] for x,c in enumerate(rr) if c]; foot=round(sum(xs)/len(xs)); ox=W//2-foot; oy=H-2-h
        pal=[]; rows=[]
        for y in range(H):
            s=''
            for x in range(W):
                gy,gx=y-oy,x-ox; c=g[gy][gx] if 0<=gy<h and 0<=gx<w else None
                if c is None: s+='.'
                else:
                    if c not in pal: pal.append(c)
                    s+=CH[pal.index(c)]
            rows.append(s)
        f=inf['fists']; hand=sorted(f,key=lambda q:(-q[2],q[0]))[0] if f else None
        n+=1; did=f'c1-{k}-{i+1}'
        doc={'nombre':f'{k}_{i+1}','pose':k,'clase':'clerigo','orden':n,'w':W,'h':H,'paleta':pal,'filas':rows,
             'mano':{'x':round(hand[0]+ox),'y':round(hand[1]+oy),'ang':30} if hand else None,
             'cabeza':{'x':round((ax+ox)*2)/2,'y':round((ay+oy)*2)/2,'ang':ang}}
        os.makedirs(f'{S}/taller/seedc1', exist_ok=True)
        json.dump(doc,open(f'{S}/taller/seedc1/{did}.json','w'))
        ws.append({'op':'set','collection':'marcos','doc_id':did,'file_path':f'{S}/taller/seedc1/{did}.json'})
json.dump(ws,open(f'{S}/taller/writesc1.json','w')); print(len(ws), 'cabeza quieto', anclas3.info(D['quieto'][0])['head'])
