/* Colour tokens: a copy of the COL block at the top of ui.html (keep the two in step).
   Sketch code never writes a hex colour anywhere else; translucent colours go through alpha(). */
export const COL = {
  bg:'#101214',card:'#17191d',card2:'#1d1f23',line:'#2e3034',edge:'#4f5153',tx:'#f4f5f6',
  mu:'#8c8e91',dim:'#5e605f',or:'#ed731f',or2:'#ec9353',bad:'#e5534b',good:'#7cc79a',
  panel:'#2a2c30',badEdge:'#5a2421',badText:'#ffb0aa',hotEdge:'#5a3418',crunchBg:'#1f1312',crunchText:'#f0a39d',
  track:'#2b2c32',water:'#5aa9d6',data:'#6fb7b0',rule:'#3a3c3f',ring:'#6a6c6f',void:'#0c0d0f',
  soft:'#c9cacf',onOr:'#160a02',okEdge:'#7a4a28',menuBg:'#202226',skin1:'#f1c7a5',skin2:'#d9a178',
  skin3:'#b97b52',skin4:'#8d5a3b',skin5:'#5e3b26',hairDark:'#2a1d14',walnut:'#5a3a22',blond:'#c9a060',
  black:'#1a1a1a',auburn:'#8a4a2a',silver:'#d8d8d8',white:'#ffffff',slate:'#9fb3c8',steel:'#7c8ea0',
  gold:'#e8c46a',suit:'#2b2d31',ink:'#111',brown:'#8a6a52',diskBody:'#2a3a3a',folder:'#1a1b1e',
  flagDark:'#c9483f',floorOffice:'#1a1714',floorLounge:'#1b1816',floorBreak:'#1d1814',floorServers:'#13161a',floorPower:'#161616',
  floorCooling:'#121719',floorData:'#141719',coal:'#16171a',floorHall:'#121316',floor:'#15171a',screen:'#0b0c0e',
  rack:'#24262a',paper:'#e8e8ea',paper2:'#cfd0d3',board:'#d8d9dc',marker:'#3a6fb0',plant:'#2f4a2f',
  shelf:'#1f2326',dataDark:'#4f8f8a',chiller:'#1d2730',chillerEdge:'#3d5a6c',tank:'#24323c',counter:'#3a2a20',
  machineOff:'#24252a',grassNight:'#0c120d',grass:'#111a12',road:'#16181b',kerb:'#1c1e21',treeNight:'#1a2a1c',
  tree:'#24402a',leafNight:'#22362a',leaf:'#2f5236',solar:'#1b2a3a',solarEdge:'#33506a',vacuum:'#3a3c40',
  ledOff:'#2f4a38',shell:'#0f1113',shellEdge:'#26282b',corridor:'#131518',corridorDash:'#1e2023',overruleBg:'#3a2a12',
  verdictBg:'#222327',divider:'#22232a',tan:'#a77a5a',towerFloor:'#3a3b42',wood:'#5a3c2a',orDeep:'#c9733a',
  metal:'#8a8b92',metalLight:'#bbb',wire:'#7a5a44',gate:'#6a6b72',lamp:'#ffd27a',lampOff:'#2a2b30',
  grid:'#24252b',chain:'#a8683c',chainDim:'#5e4636',guide:'#4a4b53',
} as const;
export type Token = keyof typeof COL;

/* alpha(token, a): an rgba() string for a token at opacity a. Strings are cached per token and
   1/40 step of opacity, so per-frame calls allocate nothing after the first few frames. */
const cache = new Map<string, string[]>();
export function alpha(t: Token, a: number): string {
  let row = cache.get(t);
  if (!row) {
    const h = COL[t], n = parseInt(h.length === 4 ? h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h.slice(1), 16);
    const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    row = [];
    for (let i = 0; i <= 40; i++) row.push('rgba(' + r + ',' + g + ',' + b + ',' + (i / 40).toFixed(3) + ')');
    cache.set(t, row);
  }
  const i = a <= 0 ? 0 : a >= 1 ? 40 : Math.round(a * 40);
  return row[i];
}

/* Fonts used on the lab canvas (from ui.html). */
export const FONT = {
  label: '500 8.5px "JetBrains Mono",monospace', // room names
  small: '500 7px "JetBrains Mono",monospace',
  tiny: '600 6px "JetBrains Mono",monospace',
  pop: '600 6.5px "JetBrains Mono",monospace',
  site: '600 9px Inter,sans-serif',
} as const;
