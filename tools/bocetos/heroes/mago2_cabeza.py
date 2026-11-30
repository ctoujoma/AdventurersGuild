# Agranda la cabeza del mago 1 px de ancho y 1 de alto (duplica la fila y la columna centrales de la cara).
import json, os, sys, glob
S=os.environ['S']; sys.path.insert(0,S)
import anclas3; anclas3.SKIN={'#985740','#c07254'}
NO={'#162240','#233a61','#27344f','#4a4548','#6e6868','#9c908c'}
CH='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
os.makedirs(f'{S}/taller/seedm3',exist_ok=True); ws=[]
for f in sorted(glob.glob(f'{S}/taller/seedm2/m1-*.json')):
    d=json.load(open(f)); P=d['paleta']; W,H=d['w'],d['h']
    g=[[P[CH.index(c)] if c!='.' else None for c in r] for r in d['filas']]
    cs=anclas3.comps(g); head=set(map(tuple,cs[0])); otros=set(p for c in cs[1:] for p in map(tuple,c))
    xs=[x for x,_ in head]; ys=[y for _,y in head]; x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    hx,hy=(x0+x1)/2,(y0+y1)/2
    t=[(x,y) for y in range(H) for x in range(W) if g[y][x] in {'#162240','#233a61','#27344f'}]
    tx=sum(a for a,_ in t)/len(t); ty=sum(b for _,b in t)/len(t)
    up = ty>hy; left = not (tx < hx-2)
    if abs(tx-hx)>abs(ty-hy) and d['cabeza']['ang']==-90: up = True  # tumbado: crece hacia arriba igual
    cand=lambda x,y: x0-2<=x<=x1+2 and y0-3<=y<=y1+1 and g[y][x] and g[y][x] not in NO and (x,y) not in otros
    mask=set(head); st=list(head)
    while st:
        x,y=st.pop()
        for dx in (-1,0,1):
            for dy in (-1,0,1):
                q=(x+dx,y+dy)
                if q not in mask and 0<=q[0]<W and 0<=q[1]<H and cand(*q): mask.add(q); st.append(q)
    ym=y0+(y1-y0+1)//2; xm=x0+(x1-x0+1)//2
    px={p:g[p[1]][p[0]] for p in mask}
    def vstep(px):
        o={}
        for (x,y),c in px.items():
            if up:
                if y<=ym: o[(x,y-1)]=c
                if y>=ym: o.setdefault((x,y),c)
            else:
                if y>=ym: o[(x,y+1)]=c
                if y<=ym: o.setdefault((x,y),c)
        return o
    def hstep(px):
        o={}
        for (x,y),c in px.items():
            if left:
                if x<=xm: o[(x-1,y)]=c
                if x>=xm: o.setdefault((x,y),c)
            else:
                if x>=xm: o[(x+1,y)]=c
                if x<=xm: o.setdefault((x,y),c)
        return o
    new=hstep(vstep(px))
    for (x,y) in mask: g[y][x]=None
    for (x,y),c in new.items():
        if 0<=x<W and 0<=y<H: g[y][x]=c
    pal=[]; rows=[]
    for r in g:
        s=''
        for c in r:
            if c is None: s+='.'
            else:
                if c not in pal: pal.append(c)
                s+=CH[pal.index(c)]
        rows.append(s)
    d['paleta']=pal; d['filas']=rows
    cb=d['cabeza']; cb['y']+= -1 if up else 0; cb['x']+= -0.5 if left else 0.5
    did=os.path.basename(f)[:-5]; json.dump(d,open(f'{S}/taller/seedm3/{did}.json','w'))
    ws.append({'op':'set','collection':'marcos','doc_id':did,'file_path':f'{S}/taller/seedm3/{did}.json','if_version':2})
json.dump(ws,open(f'{S}/taller/writesm3.json','w')); print(len(ws))
