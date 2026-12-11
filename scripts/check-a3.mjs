import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {initial,expoInitial,rendezvousInitial,layout,photoHeight,photoRect,posterWidth,posterHeight,dragPhoto,makePDF} from '../web/engine.mjs';
import {logoBox} from '../web/brand-assets.mjs';
import {handleSaves} from '../worker/saves.mjs';
const font=JSON.parse(await fs.readFile(new URL('../web/assets/font.json',import.meta.url)));
const vector=JSON.parse(await fs.readFile(new URL('../web/assets/sarzeau-vector.json',import.meta.url)));
const profile=new Uint8Array(await fs.readFile(new URL('../web/assets/coated-fogra39.icc',import.meta.url)));
const a3={...initial,kind:'spectacle-a3'};
const meetingWithSubtitle={...rendezvousInitial,subtitle:'Galette des Reines',credit:'© L’Hermine'};
const cases=[rendezvousInitial,meetingWithSubtitle,initial,expoInitial,a3,{...a3,title:'Le Moulin\ndes Autres',company:'Cie EDA'},{...a3,title:'Atelier\nde danse',subtitle:'Une découverte en mouvement',locationMode:'outside',placeName:'Salle Armorique'}];
for(const state of cases){
 const w=posterWidth(state),h=posterHeight(state),office=['spectacle-a3','rendezvous-a3'].includes(state.kind),bleedSize=office?0:8,marginSize=office?0:30,L=layout(state,font);
 for(const t of L.texts)for(const [, ...coords]of t.ops)coords.forEach((v,i)=>assert(v>=0&&v<=(i%2?h:w),`${state.kind||'spectacle'}: ${t.key} outside paper`));
 for(const position of ['left','center','right','bottom-left','bottom-center','bottom-right']){
  const b=logoBox({...state,logoPosition:position},'hermine');assert(b.x>=0&&b.x+b.w<=w);assert(b.y>=0&&b.y+b.h<=photoHeight(state));
 }
 for(const panX of [0,50,100])for(const panY of [0,50,100])for(const zoom of [1,2,3]){
  const s={...state,panX,panY,zoom},r=photoRect(s,2048,1365);
  assert(r.x<=-4+1e-8&&r.y<=-4+1e-8);assert(r.x+r.w>=w+4-1e-8&&r.y+r.h>=photoHeight(s)-1e-8);
  const next=dragPhoto(s,r,9999,-9999);assert(next.panX>=0&&next.panX<=100&&next.panY>=0&&next.panY<=100);
 }
 const blob=await makePDF({state,font,vector,profile,photo:{width:1,height:1,data:new Uint8Array([1,2,3,4])}});
 const text=new TextDecoder('latin1').decode(await blob.arrayBuffer());
 const box=key=>text.match(new RegExp('/'+key+' \\[([^\\]]+)\\]'))[1].split(' ').map(Number).map(v=>v*25.4/72);
 const trim=box('TrimBox'),bleed=box('BleedBox'),media=box('MediaBox');
 assert(Math.abs(trim[2]-trim[0]-w)<1e-4);assert(Math.abs(trim[3]-trim[1]-h)<1e-4);
 assert(Math.abs(bleed[2]-bleed[0]-w-bleedSize)<1e-4);assert(Math.abs(bleed[3]-bleed[1]-h-bleedSize)<1e-4);
 assert(Math.abs(media[2]-w-marginSize)<1e-4&&Math.abs(media[3]-h-marginSize)<1e-4);
 assert(!text.includes('/Font '));assert(text.includes('/DeviceCMYK'));assert(text.includes('/OutputIntents'));
}
// Actual save handler: new namespace, round trip, isolation and stale writes.
const objects=new Map();let version=0;
const env={BUCKET:{async get(key){const o=objects.get(key);return o?{...o,text:async()=>o.value}:null;},async put(key,value,opts){const old=objects.get(key);if(opts.onlyIf?.etagDoesNotMatch==='*'&&old||opts.onlyIf?.etagMatches&&opts.onlyIf.etagMatches!==old?.etag)return null;const o={value,etag:String(++version),customMetadata:opts.customMetadata};objects.set(key,o);return o;},async list({prefix}){return {objects:[...objects].filter(([k])=>k.startsWith(prefix)).map(([key,o])=>({key,...o})),truncated:false};}}};
const call=(kind,id,method='GET',record,etag)=>handleSaves(new Request('https://example.test/api/saves/'+kind+(id?'/'+id:''),{method,...(record?{headers:{'Content-Type':'application/json',...(etag?{'If-Match':etag}:{'If-None-Match':'*'})},body:JSON.stringify(record)}:{})}),env);
const record={version:1,name:'Test A3',state:a3,imageUrl:'assets/labes.jpg',photoName:'labes.jpg',example:'labes'};
assert.equal((await call('spectacle-a3','draft','PUT',record)).status,200);
const draft=await (await call('spectacle-a3','draft')).json();assert.deepEqual(draft.record.state,a3);
assert.equal((await (await call('spectacle','draft')).json()).record,null);
assert.equal((await (await call('expo','draft')).json()).record,null);
assert.equal((await call('spectacle-a3','draft','PUT',record)).status,409);
assert.equal((await call('spectacle-a3','draft','PUT',{...record,state:{...a3,title:'Atelier'}},draft.etag)).status,200);
assert.equal((await call('spectacle-a3','draft','PUT',{...record,state:initial},draft.etag)).status,400);
const id='00000000-0000-4000-8000-000000000001';
assert.equal((await call('spectacle-a3',id,'PUT',record)).status,200);
assert.equal((await (await call('spectacle-a3','')).json()).length,1);
assert.equal((await (await call('spectacle','')).json()).length,0);
for(const name of ['index.html','spectacles-ateliers-a3.html','expositions.html','logos-polices.html','sauvegardes.html']){
 const html=await fs.readFile(new URL('../web/'+name,import.meta.url),'utf8');assert(html.includes('href="spectacles-ateliers-a3.html"'));
 assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
}
console.log('A3 and existing-format geometry, crop, PDF boxes, CMYK, navigation and save isolation: OK');

// The convivial template keeps the photo tall, its invitation on one line,
// and rejects text that would collide with the date or the footer.
assert.equal(photoHeight(rendezvousInitial),268);
const rdv=layout(rendezvousInitial,font);
const {subtitle:emptySubtitle,...legacyMeeting}=rendezvousInitial;
assert.deepEqual(layout(legacyMeeting,font),rdv);
assert.deepEqual(layout({...legacyMeeting,subtitle:'   '},font),rdv);
const longSubtitle='Une rencontre conviviale autour de la galette des Reines';
const withSubtitle=layout({...meetingWithSubtitle,subtitle:longSubtitle},font);
const [heading,subheading]=withSubtitle.texts;
assert.equal(subheading.text,longSubtitle);
assert.equal(heading.size,subheading.size);
assert(heading.size<rendezvousInitial.titleSize);
const ordinates=text=>text.ops.flatMap(([, ...coords])=>coords.filter((_,i)=>i%2===1));
const topOf=text=>Math.min(...ordinates(text));
const bottomOf=text=>Math.max(...ordinates(text));
const optionalRows=[
 ['subtitle','Sous-titre','en concert'],
 ['company','Compagnie','Le quintette'],
 ['genre','Discipline','Jazz flamenco'],
];
for(const kind of ['spectacle','spectacle-a3']){
 for(const title of ['Antonio Lizana 5tet','Antonio Lizana\n5tet']){
  for(let mask=0;mask<8;mask++){
   const state={...initial,kind,title,titleSize:38,dateSize:27,date:'2027-01-15',time:'20:30'};
   optionalRows.forEach(([field,,value],i)=>{state[field]=mask&(1<<i)?value:'   ';});
   const {texts}=layout(state,font);
   const date=texts.find(t=>t.key==='Date');
   const lastLine=texts[texts.indexOf(date)-1];
   assert(bottomOf(lastLine)<topOf(date),'The date must clear the line above it');
   assert(bottomOf(date)<topOf(texts.find(t=>t.key==='Tarifs')),'The date must clear the price line');
   optionalRows.forEach(([field,label],i)=>{
    assert.equal(texts.some(t=>t.key===label),Boolean(mask&(1<<i)));
    if(mask&(1<<i)){
     const without=layout({...state,[field]:''},font).texts.find(t=>t.key==='Date');
     assert(topOf(without)<topOf(date),`Removing ${field} should move the date up`);
    }
   });
  }
 }
}
const presentation=withSubtitle.texts.find(t=>t.key==='Présentation');
assert(Math.min(...ordinates(heading))>photoHeight(meetingWithSubtitle));
assert(Math.max(...ordinates(heading))<Math.min(...ordinates(subheading)));
assert(Math.max(...ordinates(subheading))<Math.min(...ordinates(presentation)));
assert.equal(rdv.texts.filter(t=>t.key==='Présentation').length,3);
assert.equal(rdv.texts.filter(t=>t.key==='Invitation').length,1);
assert.throws(()=>layout({...rendezvousInitial,description:'Texte très long '.repeat(150)},font),/trop long/);
assert.throws(()=>layout({...rendezvousInitial,title:'Deux\nlignes'},font));
const meeting={...record,state:meetingWithSubtitle,imageUrl:'assets/ptite-bouffe.jpg',example:'ptite-bouffe'};
assert.equal((await call('rendezvous-a3',id,'PUT',meeting)).status,200);
const opened=await (await call('rendezvous-a3',id)).json();assert.deepEqual(opened.record.state,meetingWithSubtitle);
assert.equal((await call('spectacle-a3',id,'PUT',meeting)).status,400);
assert.equal((await (await call('rendezvous-a3','')).json()).length,1);
const html=await fs.readFile(new URL('../web/rendez-vous.html',import.meta.url),'utf8');
assert(html.includes('data-poster-kind="rendezvous-a3"'));assert.equal((html.match(/aria-current="page"/g)||[]).length,1);
assert(html.includes('id="description"'));assert(html.includes('id="subtitle"'));assert(!html.includes('id="company"'));
console.log('Rendez-vous layout, overflow, new save namespace and reopening: OK');
