// Offline progress: on load, simulate the time away (capped at 8 h) and summarise it.
import { ERAS, built, derive, ending, fmt, tick, totT } from '../sim/logic.ts';
import { modal, showEnding } from './modals.ts';
import { KEY, fresh, s } from './state.ts';
import { TK } from './tasks/index.ts';
/** What changed while the player was away, for the 'while you were away' sheet. */
export interface Away { T: number; c: number; hacked: number; era: number; sk: number[]; sec: number; end?: boolean; }
export let away: Away | null=null;
try{const last=+(localStorage.getItem(KEY+'-t') as string);if(last&&!fresh){let sec=Math.min(8*3600,(Date.now()-last)/1000);if(sec>60){const b: Away={T:totT(s),c:s.c,hacked:s.hacked,era:s.era,sk:s.st.map((x,k)=>x.built?derive(s).sd[k]!.skill:0),sec};let n=0;while(sec>0&&n<20000){const d=Math.min(2,sec);tick(s,d);sec-=d;n++;}b.end=s.events.some(e=>e.type==='ending');s.events=[];if(b.sec>=300||b.end)away=b;}}}catch(e){}
export function showAway(b: Away){const h=Math.floor(b.sec/3600),mi=Math.floor(b.sec%3600/60),G=derive(s);const sk=built(s).map(x=>TK[x.k].name+' '+Math.round(b.sk[x.k]*100)+'→'+Math.round(G.sd[x.k]!.skill*100)+'%');
  modal('while you were away',(h?h+'h ':'')+mi+'m of training',['Capability <b>+'+fmt(totT(s)-b.T)+'</b>, money <b>+$'+fmt(s.c-b.c)+'</b>.','Skill: '+sk.join(' · ')+'.',(s.hacked-b.hacked)>totT(s)*.01?'<span style="color:var(--bad)">'+fmt(s.hacked-b.hacked)+' points of fake progress slipped past the graders.</span>':'Almost nothing fooled the graders.'].concat(s.era>b.era?['A new era began: <b>'+ERAS[s.era].name+'</b>.']:[]),'Back to it');
  if(b.end)setTimeout(()=>showEnding(ending(s)),50);}
