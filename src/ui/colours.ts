// The colour tokens. Imported first by main.ts, so the CSS custom properties are set before anything draws.

/* ===== colour tokens: the only place in the game's sources where hex colours may appear (tools/rules.py checks).
   CSS reads them as var(--name), canvas code as COL.name. ===== */
export const COL={
bg:'#101214',card:'#17191d',card2:'#1d1f23',line:'#2e3034',edge:'#4f5153',tx:'#f4f5f6',
mu:'#8c8e91',dim:'#7d7f82',or:'#ed731f',or2:'#ec9353',bad:'#e5534b',good:'#7cc79a',real:'#5fd18f',realBg:'#16301f',
panel:'#2a2c30',badEdge:'#5a2421',badText:'#ffb0aa',hotEdge:'#5a3418',
track:'#2b2c32',water:'#5aa9d6',data:'#6fb7b0',rule:'#3a3c3f',ring:'#6a6c6f',void:'#0c0d0f',edgeDark:'#090e0e',edgeDay:'#18291f',edgeNight:'#0a1214',
soft:'#c9cacf',cream:'#ece0c4',onCream:'#2a2418',blueprint:'#1b3a55',blueInk:'#d3e8f8',blueLine:'#8fbee2',onOr:'#160a02',okEdge:'#7a4a28',menuBg:'#202226',skin1:'#f1c7a5',skin2:'#d9a178',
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
/* the 3D look (docs/ART.md, "The 3D look: the standard"): not CSS properties, read as LOOK.name by src/study/ */
export const LOOK={
wall:{ face: '#2f2c33', face2: '#211f25', cap: '#4b4751', out: '#19181c', foot: '#121114' },
floor:{ wood: ['#4a3323', '#3d2a1d', '#59402c'], lab: ['#302d2e', '#292627', '#383435'], raised: ['#222e3b', '#1b2530', '#2b394a'], slate: ['#2c333b', '#252b32', '#353d46'], checker: ['#4a3528', '#33241b', '#553e2f'], teal: ['#27403f', '#1e3231', '#2f4b4a'], carpet: ['#3a2c38', '#32252f', '#443441'], concrete: ['#353331', '#2d2b29', '#3d3b38'], dark: ['#211f29', '#1a1821', '#2b2835'] } as Record<string, [string, string, string]>,
ground:{ grass: '#1d3323', grass2: '#25402b', blade: '#345637', lawn: '#1a2e1f', stone: '#39332e', stone2: '#443d37', kerb: '#211e1b', plinth: '#1b191c', earth: '#3b3027', earth2: '#2c241e', hall: '#242127', hall2: '#2a272e' },
walk:{ stone: '#433c36', stone2: '#4b443d', edge: '#574f46', kerb: '#25211e', mat: '#5a3a22', step: ['#4e463f', '#443d36', '#3a342e'] }, // the long walk and the one stone floor (docs/design/CAMPUS.md)
road:['#1d1c1f', '#343238', '#4b4840'], // the road
rail:['#3a3028', '#6f737b', '#39372f'], // the railway: sleepers, rails, ballast
town:['#5f5b54', '#b08f45', '#46423c', '#4b3f35', '#453d35', '#5a5044', '#362f28', '#5d5245', '#675b4d'], // the town
paving:['#4d463f'], // a path's lit edge
yard:['#2a2a2e', '#343438', '#8fdcff'], // the data halls' yard; a running rack's lamp
maze:['#c9a274', '#d4571a', '#5f4128', '#a87848', '#1b1d21'], // the maze table
mazeOwn:['#a79dc6', '#d4571a', '#6c6f88', '#d3cfe6', '#1b1d21'], // the same once the robots have rebuilt it: pale metal lit from inside (the path stays orange, a cheat red)
mazeTable:{ wood: { rim: '#7b5130', rimTop: '#a9744a', floor: '#dcbd90', floor2: '#d5b484', top: '#5b3719', face: '#a87d52', shade: 'rgba(70,40,16,.55)', route: '#e2520f', glow: 'rgba(226,82,15,.28)' }, own: { rim: '#8b86a3', rimTop: '#dedaea', floor: '#c6bddf', floor2: '#beb5d9', top: '#3a3260', face: '#968bbd', shade: 'rgba(40,30,90,.45)', route: '#e2520f', glow: 'rgba(226,82,15,.25)' } }, // the same two tables on the bench, seen from above (src/ui/tasks/mazetable.ts)
sortTable:{ wood: { frame: '#5d3d25', back: '#25423f', top: '#c79a68', edge: '#7b5130', shade: 'rgba(0,0,0,.35)', parcel: '#d9964e', dark: '#b87a3a', lid: '#f0b975', tape: '#e9c592', ink: '#f1ece2' }, own: { frame: '#8b86a3', back: '#2b4a4c', top: '#dedaea', edge: '#a29cba', shade: 'rgba(0,0,0,.35)', parcel: '#d9964e', dark: '#b87a3a', lid: '#f0b975', tape: '#e9c592', ink: '#f1ece2' } }, // Sorting's bench seen from the front (src/ui/tasks/sorttable.ts): every parcel is the same
made:'#b79cff', // the one light that means "made by the robots": nothing else may use it (docs/ART.md)
stand:['#3a3740', '#141317'], // a wall screen's frame
conduit:['#17161a', '#3a3640'], // the Machine's unlit conduits
shed:['#3d4249','#4a5059','#2b2f35','#2f343b','#555c66','#5aa9d6','#2a2f36'], // the data halls
led:['#7fd4ff', '#33566b'], // rack lights
night:['#2b3160'], // what the night multiplies the picture by
townTag:['#e8c9a0'], // the town's name
river:{ blue: ['rgba(38,66,92,.62)', 'rgba(143,190,226,.14)', '#8fbee2'], bank: '#15130f', stone: ['#3c3a3b', '#2e2d30', '#4a4746'], water: ['#1b5a74', '#15465c', '#0f3449', '#0a2438'], ripple: '#5fa6c0', deck: ['#6b4a30', '#5d3f29', '#7a5638'], rail: '#8a6240', post: '#4a3220', soil: '#33261c', pink: '#ff86c8', road: ['#2b292b', '#343134', '#4a463f'],
  wall: '#c9a576', cap: '#7a4a2c', out: '#5f3a22', foot: '#2a1c12', kerb: ['#2b2724', '#7d7466'], sign: ['#17181b', '#33353a'], roof: ['#6f6266', '#5e6678', '#7a6860', '#626068'], // timber walls, the stone under them and at their doors; grading's sign, its two marks dark at rest
  floor: { office: ['#554d43', '#4e473d'], maze: ['#49436e', '#433d65'], grading: ['#4f565f', '#484f57'], servers: ['#273a50', '#233549'], sort: ['#34605d', '#2f5856'], data: ['#684a2f', '#60442b'], arith: ['#6c6238', '#635a33'], tower: ['#3a4e73', '#35486a'], circuit: ['#375c3d', '#325538'], games: ['#594053', '#523b4c'], arc: ['#6a6c70', '#626367'], power: ['#685a2a', '#605326'], cooling: ['#2d6366', '#295b5e'], break: ['#606f37', '#586632'], fold: ['#6f5067', '#66495f'], draw: ['#7e7560', '#746c58'], kernel: ['#47413c', '#413b37'], code: ['#334156', '#2e3b4f'], lounge: ['#563e5a', '#4f3953'], evals: ['#4f565f', '#484f57'], hall: ['#33303a', '#2b2932'] } as Record<string, [string, string]> }, // each room's floor in two close tones (docs/design/RIVER.md, part 3): never red, never our orange // the river (src/river/ground.ts): its bank and stones, the water from the edge to the middle, the light on it, the bridge, a kitchen garden's beds, the village street
heads:['#f1c7a5', '#5a3a22', '#b97b52', '#1d1d1f', '#6b4630', '#2a1d14', '#d9a178', '#c9a060', '#888888', '#33363d'], // skin, hair, a missing jacket, trousers
folk:{job:{ you: '#e9e9ec', res: '#c9692f', cur: '#4f9a94', grader: '#6d86a3', eng: '#4c5f75', expert: '#d9ae4a', ines: '#e0a92e', otto: '#7d4f6e', builder: '#d3dc52' },skin:['#f1c7a5', '#d9a178', '#b97b52', '#8d5a3b', '#6b4630'],hair:['#2a1d14', '#5a3a22', '#c9a060', '#1d1d1f', '#8a4a2a', '#b9b9bd'],rest:['#33363d', '#2f3a4c', '#4a4038'],town:['#a5523a', '#7f8f5a', '#c9b48a', '#6f5a7a', '#8a6a4a', '#b98f98'],townRest:['#4a4038', '#5a5148', '#3f4a42'],box:'#c79a63',inesRest:'#27405a',white:'#f2f2f4',cap:'#3f8f45'}
};
/* ===== end of colour tokens ===== */
