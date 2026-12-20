const L=require('./logic.js');const {shop,benchRound}=require('./sim.js');
const mins=+process.argv[2];const s=L.newState(0);let bl=0;
for(let t=0;t<mins*60;t++){if(t<240||bl>0){if(t%4===0)benchRound(s,0.8);bl--;} if(t%600===0||t<240){shop(s);bl=60;} L.tick(s,1);s.events.length=0;}
s.events=[];s.rv={ups:{}};console.log(JSON.stringify({s,ui:{open:false,notes:[{k:'start',t:0}]}}));
