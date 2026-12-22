import json,random
R=[]
def room(id,name,x,y,w,h,floor,props,door='s',**k): R.append(dict(id=id,name=name,x=x,y=y,w=w,h=h,floor=floor,door=door,props=props,**k))
def desks(xs,ys,k='desk_n'): return [p for y in ys for x in xs for p in ([k,x,y],['chair_n' if k=='desk_n' else 'chair_s',x,y+(.72 if k=='desk_n' else -.62)])]
# first house
room('office','your office',0,1.2,7.4,6.2,'wood',[['shelf_books',1.6,.4],['board',4.6,.25],['desk_s',3.4,3.3],['chair_s',3.4,2.6],['plant',6.6,1],['lamp',.7,4.6],['plant2',6.7,5.4]])
room('maze','mazes',8,0,11,7.4,'lab',[['maze_table',5.7,4.35],['shelf_mazes',8.6,.4],['shelf_mazes',2.0,.4],['board',5.2,.25],['plant',10.4,.9],['desk_n',1.35,4.2],['chair_n',1.35,4.95],['lamp',10.4,6.2],['crate',.8,6.6],['stool',9.2,5.9]])
room('grading','grading office',0,10.6,11.2,6,'slate',desks((1.6,4.1,6.6,9.1),(2.2,4.5))+[['board',8.4,.25],['plant2',10.6,.8]],'n')
room('break','break room',11.8,10.6,7.2,6,'checker',[['counter',2.1,.7],['sofa',5.2,1.9],['round_table',2.2,3.7],['stool',1.2,3.7],['stool',3.2,3.9],['round_table',5.2,4.4],['stool',4.3,4.4],['plant',6.6,.9]],'n')
# east house
room('sort','sorting',23,.4,9.4,7,'lab',[['shelf_books',2,.4],['board',5.4,.25]]+[['crate',1.4+i*1.0,3.3+(i%2)*.1] for i in range(4)]+[['crate',1.6+i*1.1,5.2] for i in range(3)]+[['desk_n',7.4,3.4],['chair_n',7.4,4.1],['plant2',8.8,.8]])
racks=[['rack',1.0+i*.76+(1.3 if i>4 else 0),y] for y in (2.5,5.5) for i in range(10)]
room('servers','server room',23,10.6,11.4,7,'raised',racks+[['crac',10.5,2.1],['crac',10.5,5.2],['tray',2.52,2.45],['tray',7.62,2.45],['tray',2.52,5.45],['tray',7.62,5.45]],'n')
# the Machine, on the green
room('hall','machine hall',1.4,22,11,10.4,'dark',[['machine',5.5,5.4]],'n',oct=2.6)
# training block
room('arith','arithmetic',0,40.4,8.6,6,'lab',[['board',2.4,.25],['board',5.8,.25]]+desks((2,4.6,6.9),(3.4,)))
room('tower','block towers',9.2,39.2,9,7.2,'lab',[['blocks',3,3],['blocks',4.5,4.4],['blocks',6.2,2.8],['crate',1.2,5.8],['crate',2,5.9],['shelf_books',6.9,.4],['stool',7.4,4.8]])
room('circuit','circuits',18.8,40.4,8.6,6,'lab',[['shelf_books',1.8,.4],['board',5.4,.25]]+desks((2,4.4,6.8),(3,)))
room('fold','protein folding',0,50.4,11,7,'lab',[['round_table',4,3.4],['round_table',7,4.2],['shelf_mazes',2,.4],['board',8.4,.25],['plant',10.2,1]]+desks((1.6,),(5.2,)),'n')
room('draw','drawing',11.6,50.4,8.4,6.2,'wood',[['easel',1.6,2.4],['easel',3.6,3],['easel',5.6,2.4],['easel',2.6,4.8],['easel',5,4.9],['lamp',7.6,1.2],['stool',4.4,3.9]],'n')
room('kernel','gpu kernels',20.6,50.4,9,7,'lab',[['rack',1.4+i*.76,1.5] for i in range(5)]+desks((2.4,5,7.4),(4.6,))+[['board',7,.25]],'n')
# west
room('power','power',-13.6,1,8.4,6.4,'concrete',[['generator',2.4,2.2],['generator',5.6,2.2],['generator',2.4,4.6],['generator',5.6,4.6]])
room('cooling','plant',-24.6,1,9.6,6.4,'teal',[['chiller',2.2,2.2],['chiller',4.9,2.2],['chiller',7.6,2.2],['chiller',2.2,4.6],['chiller',4.9,4.6]])
room('code','code repair',-14.6,22,9.2,6,'lab',[['board',2.2,.25]]+desks((2,4.6,7.1),(3.2,)))
room('arc','abstraction',-26,21.4,10,6.6,'lab',[['round_table',3,3.4],['round_table',6.6,3.6],['shelf_mazes',2,.4],['board',7,.25]])
# east
room('games','games',40,.2,10.6,7.4,'lab',[['round_table',3,3.4],['round_table',7.2,3.4],['sofa',5,6],['shelf_books',2,.4],['board',7,.25],['stool',2,3.4],['stool',4,3.4]])
room('data','library',41,20,10.6,7,'carpet',[['shelf_books',1.8+i*2.4,y] for y in (.4,2.6) for i in range(4)]+desks((2.4,5.2,8),(4.8,)))
room('lounge','lounge',41,31,9.2,6,'carpet',[['sofa',2.4,1.6],['sofa',6.4,1.6],['round_table',4.4,3.4],['shelf_books',4.4,.4],['plant',.8,.9],['lamp',8.4,1]])
room('evals','evals',0,-15.4,11.4,6.4,'slate',[['shelf_books',1.8+i*2.5,.4] for i in range(4)]+desks((2,4.6,7.2,9.6),(3.6,)))
kept=[['translation',52,.6,9,6.4],['lab science',52,9.4,9.6,7],['red team',-26,32,9.4,6],['interp',-14.6,32,8,6],['robot hand',38,48,10.4,8],['robot factory',36,62,19,8.4],['glasshouse',-35.6,1,8.6,6.4],['hedge maze',-22,43,13,13],['station',26,72.6,9,4.4]]
B=[['first house',['office','maze','grading','break']],['east house',['sort','servers']],['machine hall',['hall']],['training block',['arith','tower','circuit','fold','draw','kernel']],['west wing',['code','arc']],['games wing',['games']],['power',['power']],['plant',['cooling']],['library',['data']],['lounge',['lounge']],['evals',['evals']]]
# the hallway of each building with one: x0, x1, y of its middle, its half width
halls={'first house':[-.3,19.3,9.0],'east house':[22.7,34.7,9.0],'training block':[-.3,29.9,48.4]}
paths=[[[-2.6,-8],[-2.6,3],[-2.4,9],[-3,16],[-2.2,20],[-2.6,30],[-2.2,38],[-1.6,48.4]],[[19.3,9],[21,9],[22.8,9]],[[-2.4,9],[-.3,9]],[[-2.4,9],[-9,8.8],[-20,8.8]],
[[20.9,9],[20.8,14],[19.6,19],[14,20.2],[6.9,20.4],[6.9,22]],[[19.6,19],[17.6,24],[16.2,28],[18,33],[24,36.4],[31,40],[31.6,48.4],[29.9,48.4]],[[16.2,28],[14.4,33.4],[8,35.6],[-2.3,36.4]],
[[34.6,9],[37,9],[45,9.4]],[[37,9],[37.4,18],[38.4,28.6],[46,29],[46,27.4]],[[38.4,28.6],[34,33],[24,36.4]],[[-2.8,29.4],[-10,29.6],[-21,29.4]],[[-2.6,-8],[5,-8.2],[5.6,-9]],[[31.6,48.4],[32.6,58],[31,66],[30.4,72.6]],[[32.6,59],[40,59.6],[46,60.4]],[[-2.2,38],[-9,40.6],[-15,42.6]]]
q=random.Random(4);T=[]
lawn=[['pond',24.4,28.2],['picnic',17.6,30.6] if 0 else ['picnic',21.4,23.6],['bench',22.6,31.0],['cart',30.4,24.2],['post',18.9,21.2],['post',29,32],['bush',28.1,30.4],['bush',20.2,28.9],['tree1',31.6,29.4],['tree2',27.4,22.0],['tree1',18.6,26.1]]
rooms_box=[(r['x']-1.2,r['y']-2.4,r['x']+r['w']+1.2,r['y']+r['h']+1.6) for r in R]+[(k[1]-.4,k[2]-1,k[1]+k[3]+.4,k[2]+k[4]+1) for k in kept]+[(18.5,20,34.5,34),(-40,-12.6,66,-7.4),(-2,58,31,80),(-60,76,90,130),(13,20,19,36)]
rooms_box=[b for b in rooms_box if b!=(-2,58,31,80)]+[(-1.5,59.6,30,75)]
import math
def near(x,y): return min(math.hypot(x-(a[0]+(b[0]-a[0])*t/8),y-(a[1]+(b[1]-a[1])*t/8)) for p in paths for a,b in zip(p,p[1:]) for t in range(9))
i=0
while len(T)<150 and i<4000:
    i+=1;x,y=q.uniform(-39,64),q.uniform(-20,76)
    if any(a<x<c and b<y<d+.4 for a,b,c,d in rooms_box) or near(x,y)<1.7 or any(math.hypot(x-t[1],y-t[2])<1.9 for t in T): continue
    T.append([q.choice(['tree1','tree2','tree2','bush','tree1']),round(x,1),round(y,1)])
# the town: order is the order it grows in
town=[['tower',30,90.6],['house1',22,91],['house2',26,91.2],['house3',35.4,91],['shop',39.6,91],['house1',17.4,91.2],
['clinic',45,91],['house2',13.4,91],['house3',22.4,98.4],['house1',27.6,98.6],['school',36.6,98.8],['shop',31.6,98.5],['house2',18.4,98.6],['house1',43,98.6],['house2',49.8,91.2],['house3',53.4,91],['house1',9.4,91],['house3',14,98.6],['house2',47,98.6],['house1',50.6,98.6],['house3',20,105.6],['house2',24,105.8],['house1',27.4,105.6],['house3',31.4,105.6],['house2',35.2,105.8],['house1',38.6,105.6],['house3',42.8,105.6],['shop',47,105.6],['house2',10,98.8],['house1',16,105.7]]
json.dump(dict(rooms=R,kept=kept,buildings=B,halls=halls,paths=paths,props=lawn+T,town=town,south=dict(halls=[[0,61,9,8],[9.4,61,9,8],[18.8,61,9,8]],yard=[0,71,27.8,3])),open('src/study/scene.json','w'),separators=(',',':'))
print(len(R),len(T))
