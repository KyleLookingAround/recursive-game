// The colour tokens. Imported first by main.ts, so the CSS custom properties are set before anything draws.

/* ===== colour tokens: the only place in the game's sources where hex colours may appear (tools/rules.py checks).
   CSS reads them as var(--name), canvas code as COL.name. ===== */
export const COL={
bg:'#101214',card:'#17191d',card2:'#1d1f23',line:'#2e3034',edge:'#4f5153',tx:'#f4f5f6',
mu:'#8c8e91',dim:'#7d7f82',or:'#ed731f',or2:'#ec9353',bad:'#e5534b',good:'#7cc79a',real:'#5fd18f',realBg:'#16301f',
panel:'#2a2c30',badEdge:'#5a2421',badText:'#ffb0aa',hotEdge:'#5a3418',crunchBg:'#1f1312',crunchText:'#f0a39d',
track:'#2b2c32',water:'#5aa9d6',data:'#6fb7b0',rule:'#3a3c3f',ring:'#6a6c6f',void:'#0c0d0f',
soft:'#c9cacf',onOr:'#160a02',okEdge:'#7a4a28',menuBg:'#202226',skin1:'#f1c7a5',skin2:'#d9a178',
skin3:'#b97b52',skin4:'#8d5a3b',skin5:'#5e3b26',hairDark:'#2a1d14',walnut:'#5a3a22',blond:'#c9a060',
black:'#1a1a1a',auburn:'#8a4a2a',silver:'#d8d8d8',white:'#ffffff',slate:'#9fb3c8',steel:'#7c8ea0',
gold:'#e8c46a',suit:'#2b2d31',ink:'#111',brown:'#8a6a52',diskBody:'#2a3a3a',folder:'#1a1b1e',
flagDark:'#c9483f',floorOffice:'#2b2118',floorLounge:'#291f26',floorBreak:'#2c211b',floorServers:'#18202a',floorPower:'#242320',
floorCooling:'#17262b',floorData:'#1b2729',coal:'#20242b',floorHall:'#1e1d21',floor:'#221f20',screen:'#0b0c0e',
rack:'#3b4049',paper:'#e8e8ea',paper2:'#cfd0d3',board:'#d8d9dc',marker:'#3a6fb0',plant:'#3d6a45',
shelf:'#1f2326',dataDark:'#4f8f8a',chiller:'#1d2730',chillerEdge:'#3d5a6c',tank:'#24323c',counter:'#5a4030',
grassNight:'#0e1611',grass:'#16221a',road:'#16181b',kerb:'#1c1e21',treeNight:'#1a2a1c',
tree:'#24402a',leafNight:'#22362a',leaf:'#2f5236',solar:'#1b2a3a',solarEdge:'#33506a',vacuum:'#3a3c40',
ledOff:'#2f4a38',shell:'#0f1215',shellEdge:'#3a3e44',corridor:'#14171b',corridorDash:'#1d2126',overruleBg:'#3a2a12',
verdictBg:'#222327',divider:'#22232a',tan:'#a77a5a',towerFloor:'#3a3b42',wood:'#5a3c2a',orDeep:'#c9733a',
metal:'#8a8b92',metalLight:'#bbb',wire:'#7a5a44',gate:'#6a6b72',lamp:'#ffd27a',lampOff:'#2a2b30',
grid:'#24252b',chain:'#a8683c',chainDim:'#5e4636',guide:'#4a4b53',
arc0:'#000000',arc1:'#1e93ff',arc2:'#f93c31',arc3:'#4fcc30',arc4:'#ffdc00',arc5:'#999999',arc6:'#e53aa3',arc7:'#ff851b',
arc8:'#87d8f1',arc9:'#921231',arcLine:'#2c2e33',
/* the set (docs/ART.md): each floor's second tone, walls seen from the south (a cap, and the face under it), desks and soft furniture */
floorOffice2:'#35291d',floorLounge2:'#32262e',floorBreak2:'#372a21',floorServers2:'#1f2935',floorPower2:'#2b2a26',floorCooling2:'#1d3036',floorData2:'#212f31',
coal2:'#272c34',floorHall2:'#28262c',floor2:'#2a2526',foundation:'#101317',path:'#30343a',pathEdge:'#212529',wallCap:'#5d626a',wallFace:'#353940',wallFoot:'#202328',
deskTop:'#524e4b',deskEdge:'#302e2d',cloth:'#5a4450',cloth2:'#463541',leafLight:'#5c8f60',pot:'#7a5238'
};
export type Colour = keyof typeof COL;
for(const k in COL)document.documentElement.style.setProperty('--'+k,COL[k as Colour]);
/* ===== end of colour tokens ===== */
