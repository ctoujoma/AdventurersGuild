import json, os
S=os.environ['S']; D=json.load(open(f'{S}/hoja3.json'))
SKIN={'#c47a5c','#a8674f','#8d5540'}
def comps(g):
    h,w=len(g),len(g[0]); seen=set(); out=[]
    for y in range(h):
        for x in range(w):
            if g[y][x] in SKIN and (x,y) not in seen:
                st=[(x,y)]; seen.add((x,y)); pts=[]
                while st:
                    a,b=st.pop(); pts.append((a,b))
                    for dx in (-1,0,1):
                        for dy in (-1,0,1):
                            X,Y=a+dx,b+dy
                            if 0<=X<w and 0<=Y<h and (X,Y) not in seen and g[Y][X] in SKIN: seen.add((X,Y)); st.append((X,Y))
                out.append(pts)
    return sorted(out,key=len,reverse=True)
def info(g):
    cs=comps(g); head=cs[0]
    xs=[p[0] for p in head]; ys=[p[1] for p in head]
    fists=[(round(sum(p[0] for p in c)/len(c),1),round(sum(p[1] for p in c)/len(c),1),len(c)) for c in cs[1:] if len(c)>=2]
    return {'head':[min(xs),min(ys),max(xs),max(ys)],'fists':fists,'w':len(g[0]),'h':len(g)}
if __name__=='__main__':
    for k in D:
        for i,g in enumerate(D[k]): print(k,i+1,info(g))
