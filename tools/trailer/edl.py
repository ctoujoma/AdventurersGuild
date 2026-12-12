# Guion del montaje: (t0, t1) en segundos del tráiler; f0 = primer fotograma de la grabación;
# a/b = encuadre al principio y al final (centro x, centro y, ancho relativo).
DUR=61.0
BARS=None
C=[]
def clip(src,t0,t1,f0=0,a=(0.5,0.5,1.0),b=None,speed=1.0,**k):
    d=dict(src=src,t0=t0,t1=t1,f0=f0,a=a,b=b or a,speed=speed); d.update(k); C.append(d); return d
DARK={'exp':0.85}
# A · intro (tormenta)
clip('tav-tormenta-ancho',0.30,4.83,0,(0.5,0.5,1.0),(0.45,0.45,0.8),speed=0.85,fade_in=0.4)
clip('tav-tormenta-salon',4.83,7.5,0,(0.5,0.5,0.9),(0.52,0.52,0.72),speed=0.56)
# B · construir (día)
clip('tav-dia-ancho',7.5,9.0,5,(0.5,0.52,1.0),(0.5,0.5,0.88))
clip('tav-dia-salon',9.0,10.0,0,(0.5,0.5,0.9),(0.52,0.5,0.8))
clip('tav-dia-forja',10.0,10.75,0,(0.5,0.5,0.85),(0.46,0.5,0.75))
clip('tav-dia-cocina',10.75,11.5,0,(0.45,0.5,0.8),(0.55,0.5,0.8))
clip('tav-dia-armeria',11.5,12.25,0,(0.5,0.5,0.85),(0.5,0.5,0.72))
clip('tav-dia-biblioteca',12.25,13.0,0,(0.55,0.5,0.8),(0.45,0.5,0.8))
clip('tav-dia-alquimia',13.0,13.5,0,(0.5,0.5,0.75),(0.5,0.5,0.68))
clip('tav-dia-tiro',13.5,14.0,0,(0.5,0.5,0.75),(0.5,0.5,0.68))
clip('tav-dia-capilla',14.0,14.5,0,(0.5,0.5,0.75),(0.5,0.5,0.68))
clip('tav-dia-tesoro',14.5,15.0,0,(0.5,0.5,0.75),(0.5,0.5,0.62))
# C · cae la noche
clip('tav-tarde-ancho',15.0,16.5,0,(0.5,0.5,1.0),(0.5,0.5,0.9))
clip('tav-noche-ancho',16.5,18.0,0,(0.5,0.5,0.95),(0.5,0.5,0.85))
clip('tav-noche-salon',18.0,19.0,0,(0.5,0.5,0.85),(0.5,0.5,0.7))
clip('raid2',19.0,20.0,20,(0.46,0.48,0.55),(0.46,0.48,0.45))
# destellos de los jefes, cada medio pulso
teas=[('boss-sierpe-h',95,(0.8,0.55,0.4)),('boss-dragona',300,(0.75,0.55,0.4)),('boss-reina',150,(0.75,0.45,0.35)),('boss-ahogado-h',180,(0.7,0.55,0.35)),('boss-jabali',360,(0.65,0.6,0.4)),('boss-bestia-h',150,(0.7,0.62,0.45))]
for i,(s,f,a) in enumerate(teas):
    t=20.0+i*0.36; clip(s,t,t+0.14,f,a,speed=0.0,grade={'exp':1.25})
# D · primer golpe: defender la taberna
D=22.5
clip('raid2',D,D+1.5,100,(0.47,0.48,0.5),(0.47,0.48,0.4))
clip('boss-bestia-h',D+1.5,D+2.5,190,(0.55,0.62,0.75),(0.6,0.65,0.6))
clip('raid2',D+2.5,D+3.5,288,(0.66,0.46,0.55),(0.68,0.47,0.45))
clip('boss-ahogado-h',D+3.5,D+4.5,135,(0.55,0.6,0.7),(0.6,0.6,0.6))
clip('boss-reina',D+4.5,D+5.5,40,(0.5,0.6,0.8),(0.55,0.6,0.7))
clip('raid2',D+5.5,D+6.5,355,(0.53,0.47,0.48),(0.53,0.47,0.4))
clip('boss-jabali',D+6.5,D+7.5,120,(0.5,0.62,0.75),(0.55,0.63,0.62))
clip('boss-bestia-h',D+7.5,D+8.5,90,(0.5,0.62,0.8),(0.5,0.62,0.7))
clip('raid2',D+8.5,D+9.5,392,(0.52,0.47,0.42),(0.52,0.47,0.34))
clip('boss-reina',D+9.5,D+10.5,235,(0.5,0.6,0.75),(0.5,0.6,0.65))
clip('boss-ahogado-h',D+10.5,D+11.5,360,(0.45,0.6,0.7),(0.42,0.6,0.6))
clip('boss-jabali',D+11.5,D+12.5,200,(0.55,0.62,0.7),(0.55,0.62,0.6))
clip('boss-reina',D+12.5,D+13.5,380,(0.35,0.62,0.6),(0.33,0.65,0.5))
clip('boss-bestia-h',D+13.5,D+15.0,410,(0.45,0.65,0.7),(0.4,0.68,0.55))
# E · respiro: la dragona a cámara lenta
E=37.5
clip('boss-dragona',E,41.0,150,(0.72,0.55,0.55),(0.66,0.58,0.42),speed=0.3,grade={'exp':0.95})
# F · segundo golpe: los jefes
F=41.0
clip('boss-dragona',F,F+1.0,178,(0.6,0.6,0.62),(0.58,0.6,0.55))
clip('boss-dragona',F+1.0,F+2.0,295,(0.52,0.6,0.85),(0.5,0.6,0.75))
clip('boss-sierpe-h',F+2.0,F+3.0,88,(0.6,0.6,0.75),(0.58,0.62,0.65))
clip('boss-sierpe-h',F+3.0,F+4.0,240,(0.55,0.6,0.8),(0.55,0.6,0.7))
clip('boss-reina',F+4.0,F+5.0,140,(0.62,0.55,0.65),(0.62,0.55,0.55))
clip('boss-reina',F+5.0,F+6.0,385,(0.3,0.62,0.5),(0.3,0.64,0.42))
clip('boss-ahogado-h',F+6.0,F+7.0,145,(0.62,0.58,0.6),(0.65,0.58,0.5))
clip('boss-ahogado-h',F+7.0,F+8.0,175,(0.62,0.58,0.65),(0.6,0.58,0.55))
clip('boss-jabali',F+8.0,F+9.0,350,(0.55,0.63,0.6),(0.5,0.65,0.5))
clip('boss-bestia-h',F+9.0,F+10.0,140,(0.6,0.65,0.6),(0.62,0.66,0.5))
# remate: cortes cada cuarto de segundo
fin=[('boss-sierpe-h',352,(0.5,0.62,0.85)),('boss-dragona',182,(0.55,0.6,0.6)),('raid2',378,(0.53,0.47,0.38)),('boss-reina',392,(0.3,0.65,0.45)),
     ('boss-dragona',455,(0.65,0.68,0.6)),('boss-sierpe-h',455,(0.6,0.68,0.6))]
for i,(s,f,a) in enumerate(fin):
    t=F+10.0+i*0.2; clip(s,t,t+0.2,f,a)
# G · título
G=52.5
clip('tav-tormenta-ancho',G,DUR,40,(0.5,0.5,0.95),(0.5,0.5,0.82),speed=0.5,grade={'exp':0.45,'desat':0.3,'blur':3},fade_in=0.6)
CLIPS=C
TEXTS=[
 dict(t0=0.95,t1=3.15,txt='YOUR UNCLE IS DEAD.',style='story'),
 dict(t0=3.5,t1=5.9,txt='HE LEFT YOU A TAVERN.',style='story'),
 dict(t0=6.05,t1=7.45,txt='AND A THOUSAND COINS OF DEBT.',style='story',size=56),
 dict(t0=7.5,t1=9.0,txt='BUILD IT',style='slam',size=150),
 dict(t0=10.0,t1=11.5,txt='FILL IT',style='slam',size=150),
 dict(t0=12.25,t1=13.8,txt='ARM IT',style='slam',size=150),
 dict(t0=15.3,t1=17.9,txt='BUT WHEN NIGHT FALLS...',style='story'),
 dict(t0=18.1,t1=19.9,txt='THEY COME FOR WHAT IS YOURS.',style='story',size=56),
 dict(t0=22.5,t1=24.0,txt='DEFEND',style='slam',size=170),
 dict(t0=26.5,t1=28.0,txt='HIRE HEROES',style='slam',size=130),
 dict(t0=30.5,t1=32.0,txt='SEND THEM OUT',style='slam',size=120),
 dict(t0=34.5,t1=36.6,txt='PRAY THEY COME BACK',style='slam',size=88),
 dict(t0=38.0,t1=40.7,txt='THE WILDS HAVE KINGS.',style='story'),
 dict(t0=41.0,t1=42.9,txt='THE DRAGON OF THE WHITE CROWN',style='boss',sub='LEGEND'),
 dict(t0=43.0,t1=44.9,txt='THE WYRM OF SIERRA PARDA',style='boss',sub='LEGEND'),
 dict(t0=45.0,t1=46.9,txt='THE CRYPT QUEEN',style='boss',sub='LEGEND'),
 dict(t0=47.0,t1=48.9,txt='THE DROWNED KING',style='boss',sub='LEGEND'),
 dict(t0=49.0,t1=49.95,txt='THE ASH BOAR',style='boss',sub='LEGEND'),
 dict(t0=50.0,t1=50.95,txt='THE BEAST OF GREYHOLLOW',style='boss',sub='LEGEND'),
 dict(t0=52.6,t1=DUR,txt="ADVENTURER'S GUILD",style='logo',size=150,dy=-30),
 dict(t0=54.2,t1=DUR,txt='BUILD  ·  FIGHT  ·  SURVIVE',style='small',size=34,dy=95,track=12),
 dict(t0=56.3,t1=DUR,txt='PLAY NOW IN YOUR BROWSER',style='small',size=28,dy=330,color=(255,176,46,255)),
]
cuts=sorted(set(round(c['t0'],3) for c in C))
drop=[t for t in cuts if (22.5<=t<37.5) or (41<=t<52.5)]
FX=dict(
  flash=[0.89,3.44,6.02,7.5,22.5,41.0,52.5]+[t for t in drop if abs((t-22.5)/0.5-round((t-22.5)/0.5))<1e-6 and int(round((t-22.5)/0.5))%2==0][:0]+[x['t0'] for x in TEXTS if x['style']=='slam'],
  shake=[7.5,22.5,41.0,52.5]+[x['t0'] for x in TEXTS if x['style'] in ('slam','boss')]+[t for t in drop],
  chroma=[22.5,41.0,52.5]+[t for t in drop],
  punch=[t for t in drop],
  black=[(0,0.30,0),(22.2,22.5,0),(40.85,41.0,0),(52.2,52.5,0)],
  letterbox=lambda t: 0 if t>=52.5 else 110,
)
