import {encodeGroup4} from './ccitt-group4.mjs';
import {printSettings} from './print-raster.mjs';
import {positionedPaths,logoBox} from './brand-assets.mjs';
import {instantiate,INTENT_RELATIVE_COLORIMETRIC,cmsFLAGS_BLACKPOINTCOMPENSATION} from './lcms.mjs';
export const presets={labes:{title:'Labès',company:'Cie Al Badil',genre:'Danse',date:'2026-11-08',time:'17:00',prices:'Tarifs > 13, 8 et 6€',credit:'© Dada Azouz'},asfour:{title:'Âsfour',company:'Cie Mon Grand l’Ombre',genre:'Ciné-Concert scénographié',date:'2026-11-15',time:'17:00',prices:'Tarif unique de 5€',credit:''},fils:{title:'Fils de bâtard',company:'Cie MAPS',genre:'Théâtre',date:'2027-03-19',time:'20:30',prices:'Tarifs > 13, 8 et 6€',credit:'© Lara Herbinia'}};
presets.ouverture={title:'Présentation\nde la saison 26/27',company:'Suivie du spectacle Kinetic Art de la Cie Aerstix',genre:'',date:'2026-09-25',time:'18:30',prices:'Entrée libre',credit:'© Franck Cocciolo',booking:''};
Object.assign(presets,{walters:{title:'David Walters',company:'',genre:'En concert',date:'2026-10-09',time:'20:30',prices:'Tarifs > 17, 12 et 8€',credit:'© Hugues Doerr'},bouhrizi:{title:'Badiâa Bouhrizi',company:'Love Revolt',genre:'En concert',date:'2026-11-03',time:'20:00',prices:'Tarifs > 17, 12 et 8€',credit:'',logoPosition:'bottom-right'},finalcut:{title:'Final Cut',company:'Cie Défilé / Myriam Saduis',genre:'Théâtre',date:'2026-11-25',time:'20:00',prices:'Tarifs > 13, 8 et 6€',credit:'© Marie-Françoise Plissart',logoPosition:'custom',logoCustomX:208,logoCustomY:8},badine:{title:'Je badine avec l’amour',subtitle:'(parce que tous les hommes sont si imparfaits et si affreux)',company:'Association Cliché / Sylvain Riéjou',genre:'Danse',date:'2026-12-06',time:'17:00',prices:'Tarifs > 13, 8 et 6€',credit:'© Vincent Curutchet'}});
import {isA3,a3Scale,a3Shift,posterWidth,posterHeight,spectaclePhotoHeight,rendezvousPhotoHeight,toA3Ops,outsideBox} from './poster-format.mjs';
export {posterWidth,posterHeight} from './poster-format.mjs';
export const logoWidth=s=>logoBox(s,'hermine').w;
export const photoHeight=s=>s.kind==='rendezvous-a3'?rendezvousPhotoHeight(s):s.kind==='expo'?Number(s.imageHeight||465):isA3(s)?(spectaclePhotoHeight(s)-a3Shift)*a3Scale:spectaclePhotoHeight(s);
export const tariffs={'A+':'Tarifs > 22, 15 et 10€',A:'Tarifs > 17, 12 et 8€',B:'Tarifs > 13, 8 et 6€',C:'Tarif unique de 5€',free:'Entrée libre'};
export const logoX=s=>logoBox(s,'hermine').x;
export const logoY=s=>logoBox(s,'hermine').y;
export const initial={...presets.labes,subtitle:'',logoCustomX:8,logoCustomY:8,logoPosition:'left',locationMode:'hermine',placeIntro:'L’Hermine voyage vers la...',placeName:'',placeTown:'Sarzeau',zoom:1,panX:50,panY:50,logo:'white',titleSize:31.75,dateSize:23.99,info:'Infos > 02 97 48 29 40 et lhermine.bzh',booking:'Réservations > billetterie.lhermine.bzh',venue:'espace culturel l’hermine',address:'rue du Père Coudrin / 56370 Sarzeau'};
const n=v=>Number(v.toFixed(5)).toString();
function frenchDate(d,options){return new Intl.DateTimeFormat('fr-FR',options).formatToParts(d).map(p=>p.type==='day'&&p.value==='1'?'1ᵉʳ':p.value).join('');}
// Use ordinary e/r outlines at a reduced size: imported fonts need no superscript glyphs.
function dateRuns(text){return text.split(/(ᵉʳ)/).filter(Boolean).map(t=>({text:t==='ᵉʳ'?'er':t,scale:t==='ᵉʳ'?.6:1,rise:t==='ᵉʳ'?.36:0}));}
export function dateLabel(s){const d=new Date(s.date+'T12:00:00');if(!Number.isFinite(+d))return '';let date=frenchDate(d,{weekday:'long',day:'numeric',month:'long'});date=date[0].toUpperCase()+date.slice(1);let [h,m]=s.time.split(':');return date+' / '+Number(h)+'h'+(m==='00'?'':m);}
export function textWidth(text,font,ordinal=false){if(ordinal)return dateRuns(text).reduce((w,r)=>w+textWidth(r.text,font)*r.scale,0);let w=0,prev='';for(const c of text){const g=font.glyphs[c];if(!g)throw Error('Caractère absent de la police : '+c);w+=(font.kern[prev+c]||0)+g.width;prev=c;}return w/font.units;}
export function textOps(text,font,size,x,y,ordinal=false){if(ordinal){const ops=[];for(const r of dateRuns(text)){ops.push(...textOps(r.text,font,size*r.scale,x,y-size*r.rise));x+=textWidth(r.text,font)*size*r.scale;}return ops;}let ops=[],prev='',cursor=0;const sc=size/font.units;for(const c of text){const g=font.glyphs[c];if(!g)throw Error('Caractère absent de la police : '+c);cursor+=font.kern[prev+c]||0;for(const p of g.ops){const o=[p[0]];for(let i=1;i<p.length;i+=2)o.push(x+(cursor+p[i])*sc,y-p[i+1]*sc);ops.push(o);}cursor+=g.width;prev=c;}return ops;}
export function svgPath(ops){return ops.map(([c,...a])=>({m:'M',l:'L',c:'C',h:'Z'}[c])+a.map(n).join(' ')).join(' ');}
function pdfPath(ops){return ops.map(([c,...a])=>a.map(n).join(' ')+' '+c).join('\n');}
export function layout(state, font) {
 if (state.kind === 'rendezvous-a3') return rendezvousLayout(state, font);
 if (state.kind === 'expo') return expoLayout(state, font);
 if (!isA3(state)) return spectacleLayout(state, font);

 const result = spectacleLayout({...state, kind: 'spectacle'}, font);
 return {
  notices: result.notices.map(message => message.replace(/([0-9]+) pt/, (_, size) =>
   Math.round(Number(size) * a3Scale) + ' pt')),
  texts: result.texts.map(text => ({...text, size: text.size * a3Scale, ops: toA3Ops(text.ops)})),
 };
}

function spectacleLayout(state, font) {
 const notices = [];
 const texts = [];
 function add(key, text, x, y, maxWidth, size, minSize = 4) {
  const ordinal = key === 'Date';
  const fit = Math.min(size, maxWidth / Math.max(textWidth(text, font, ordinal), .01));
  if (fit < minSize) throw Error('Texte trop long : ' + key);
  if (fit < size - .1) notices.push(key + ' : taille ajustée à ' + (fit * 72 / 25.4).toFixed(0) + ' pt');
  texts.push({key, text, ops: textOps(text, font, fit, x, y, ordinal), size: fit});
 }

 const titleLines = state.title.split('\n');
 if (titleLines.length > 2) throw Error('Le titre doit tenir sur deux lignes au maximum.');
 const twoTitleLines = titleLines.length === 2;
 const subtitle = state.subtitle?.trim();
 const pictureHeight = spectaclePhotoHeight(state);
 const titleTop = pictureHeight + (subtitle ? (twoTitleLines ? 36 : 42) : 32);
 let baseline = titleTop;
 for (const [index, titleLine] of titleLines.entries()) {
  baseline = titleTop + index * 40;
  add('Titre', titleLine, 24, baseline, 352, +state.titleSize, 14);
 }

 const details = [
  {label: 'Sous-titre', text: subtitle, minSize: 7},
  {label: 'Compagnie', text: state.company?.trim(), minSize: 8},
  {label: 'Discipline', text: state.genre?.trim(), minSize: 8},
 ].filter(detail => detail.text);
 for (const [index, detail] of details.entries()) {
  if (index === 0) {
   baseline += detail.label === 'Sous-titre' ? (twoTitleLines ? 24 : 26) : 24.2;
  } else {
   // The line following a subtitle has a little more room than the other rows.
   baseline += index === 1 && subtitle ? (twoTitleLines ? 22.2 : 24.2) : 21.2;
  }
  add(detail.label, detail.text, 24, baseline, 352, 13.4, detail.minSize);
 }

 // Keep room for the larger title when it sits directly above the date.
 const dateY = baseline + (details.length ? 28.8 : 32);
 add('Date', dateLabel(state), 24, dateY, 352, +state.dateSize, 12);
 add('Tarifs', state.prices, 24, dateY + 23.1, 295, 8.47);
 add('Informations', state.info, 24, dateY + 33.2, 295, 8.47);
 add('Réservations', state.booking, 24, dateY + 43.4, 295, 8.47);
 add('Lieu', state.venue, 24, 581.8, 295, 9.52);
 add('Adresse', state.address, 24, 591, 295, 8.47);
 const creditWidth = textWidth(state.credit, font) * 3.7;
 add('Crédit photo', state.credit, 376 - Math.min(creditWidth, 170), pictureHeight + 11.5, 170, 3.7, 2);

 if (state.locationMode === 'outside') {
  if (!state.placeName.trim()) notices.push('Indiquez le lieu du spectacle hors les murs.');
  function centre(key, text, y, size) {
   const fit = Math.min(size, 124 / Math.max(textWidth(text, font), .01));
   add(key, text, 80 - textWidth(text, font) * fit / 2, y, 124, fit, 2.5);
  }
  centre('Annonce du lieu', state.placeIntro ?? 'L’Hermine voyage vers la...', pictureHeight - 64, 8.47);
  centre('Lieu hors les murs', state.placeName, pictureHeight - 49, 12.7);
  centre('Commune', state.placeTown, pictureHeight - 38, 8.47);
 }
 return {texts, notices};
}
export function photoRect(s,w,h){const scale=Math.max((posterWidth(s)+8)/w,(photoHeight(s)+4)/h)*Number(s.zoom);let W=w*scale,H=h*scale;return {x:-4-(W-posterWidth(s)-8)*s.panX/100,y:-4-(H-photoHeight(s)-4)*s.panY/100,w:W,h:H,ppi:25.4/scale};}
export function sarzeauOps(v,s={}){if(s.kind==='rendezvous-a3')return positionedPaths({vector:v},logoBox(s,'sarzeau'));if(isA3(s))return sarzeauOps(v,{...s,kind:'spectacle'}).map(p=>({...p,ops:toA3Ops(p.ops)}));const [x,y,x2,y2]=v.box;const scale=(s.kind==='expo'?39:68)/(x2-x);return v.paths.map(p=>({...p,ops:p.ops.map(([c,...a])=>[c,...a.map((k,i)=>i%2?(s.kind==='expo'?573:555)+(k-y)*scale:(s.kind==='expo'?155:324)+(k-x)*scale)])}));}
export async function makeCMYK(rgb,profile,wasmBinary){const l=await instantiate(wasmBinary?{wasmBinary}:{locateFile:()=>new URL('./lcms.wasm',import.meta.url).href});const src=l.cmsCreate_sRGBProfile(),dst=l.cmsOpenProfileFromMem(profile,profile.length);if(!src||!dst)throw Error('Profil CMJN illisible.');const a=l.cmsFormatterForColorspaceOfProfile(src,1,false),b=l.cmsFormatterForColorspaceOfProfile(dst,1,false);const tr=l.cmsCreateTransform(src,a,dst,b,INTENT_RELATIVE_COLORIMETRIC,cmsFLAGS_BLACKPOINTCOMPENSATION);l.cmsCloseProfile(src);l.cmsCloseProfile(dst);if(!tr)throw Error('Conversion CMJN indisponible.');let out=new Uint8Array(rgb.length/3*4);try{const batch=196608;for(let i=0;i<rgb.length;i+=batch){const bytes=rgb.subarray(i,i+batch);out.set(l.cmsDoTransform(tr,bytes,bytes.length/3),i/3*4);}}finally{l.cmsDeleteTransform(tr);}return out;}
async function deflate(bytes){return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());}
const enc=new TextEncoder();const bytes=s=>enc.encode(s);
export async function makePDF({state,font,vector,profile,photo,rasters=[],brand={}}){
 const content=[],pw=posterWidth(state),height=posterHeight(state),office=isA3(state),T=office?0:15,W=pw+2*T,H=height+2*T,bleed=office?0:4,pt=72/25.4,ph=photoHeight(state),L=layout(state,font);
 content.push(`q ${n(pt)} 0 0 ${n(-pt)} ${n(T*pt)} ${n((H-T)*pt)} cm`);
 content.push(`${state.kind==='expo'?'0 0.45 1 0':state.kind==='rendezvous-a3'?'0 0.133 0.963 0.055':'0 0 1 0'} k -4 ${ph} ${pw+8} ${height+4-ph} re f`);
 content.push(`q ${pw+8} 0 0 -${ph+4} -4 ${ph} cm /Photo Do Q`);
 function drawRaster(r){const b=r.box;content.push('q');if(r.clipPhoto)content.push(`-4 -4 ${pw+8} ${ph+4} re W n`);content.push(`${n(b.w)} 0 0 ${n(-b.h)} ${n(b.x)} ${n(b.y+b.h)} cm /${r.name} Do Q`);}
 for(const r of rasters.filter(r=>r.clipPhoto))drawRaster(r);
 if(brand.hermine?.kind==='vector'){content.push(`q -4 -4 ${pw+8} ${ph+4} re W n`);for(const p of positionedPaths(brand.hermine,logoBox(state,'hermine')))content.push(p.white?'0 0 0 0 k':'0 0 0 1 k',pdfPath(p.ops),p.evenOdd?'f*':'f');content.push('Q');}
 if(state.locationMode==='outside'){const b=outsideBox(state);content.push(`0 0 1 0 k ${n(b.x)} ${n(b.y)} ${n(b.w)} ${n(b.h)} re f`);}
 content.push('0 0 0 1 k');for(const t of L.texts)content.push(pdfPath(t.ops),'f');
 for(const p of (brand.sarzeau?.kind==='vector'?positionedPaths(brand.sarzeau,logoBox(state,'sarzeau')):brand.sarzeau?[]:sarzeauOps(vector,state)))content.push(p.white?'0 0 0 0 k':'0 0 0 1 k',pdfPath(p.ops),p.evenOdd?'f*':'f');
 for(const r of rasters.filter(r=>!r.clipPhoto))drawRaster(r);
 const {markOffset,markWeight}=printSettings,markLength=6.35;
 if(!office){content.push('1 1 1 1 K '+n(markWeight/pt)+' w');
 for(const x of [0,pw])for(const y of [0,height]){const dx=x===0?-1:1,dy=y===0?-1:1;content.push(`${n(x+dx*markOffset)} ${y} m ${n(x+dx*(markOffset+markLength))} ${y} l S`,`${x} ${n(y+dy*markOffset)} m ${x} ${n(y+dy*(markOffset+markLength))} l S`);}
 for(const x of [-4,pw+4])for(const y of [-4,height+4]){const dx=x<0?-1:1,dy=y<0?-1:1;content.push(`${n(x+dx*markOffset)} ${y} m ${n(x+dx*(markOffset+markLength))} ${y} l S`,`${x} ${n(y+dy*markOffset)} m ${x} ${n(y+dy*(markOffset+markLength))} l S`);}
 }
 content.push('Q');
 const objects=[];
 const reserve=()=>{objects.push(null);return objects.length;};
 const obj=value=>{objects.push(typeof value==='string'?bytes(value):value);return objects.length;};
 const put=(id,value)=>{objects[id-1]=typeof value==='string'?bytes(value):value;};
 async function stream(dict,data,compression=true){
  const buffer=compression?await deflate(data):data,head=bytes(`<< ${dict} ${compression?'/Filter /FlateDecode ':''}/Length ${buffer.length} >>\nstream\n`),tail=bytes('\nendstream'),result=new Uint8Array(head.length+buffer.length+tail.length);
  result.set(head);result.set(buffer,head.length);result.set(tail,head.length+buffer.length);return obj(result);
 }
 async function rasterObject(r){
  let mask='';if(r.alpha){const id=await stream(`/Type /XObject /Subtype /Image /Width ${r.width} /Height ${r.height} /BitsPerComponent 8 /ColorSpace /DeviceGray`,r.alpha,false);mask=` /SMask ${id} 0 R`;}
  const common=`/Type /XObject /Subtype /Image /Width ${r.width} /Height ${r.height}${mask}`;
  if(r.monochrome)return stream(`${common} /BitsPerComponent 1 /ColorSpace /DeviceGray /Filter /CCITTFaxDecode /DecodeParms << /K -1 /Columns ${r.width} /Rows ${r.height} /BlackIs1 false /EndOfBlock true >>`,encodeGroup4(r.data,r.width,r.height),false);
  return stream(`${common} /BitsPerComponent 8 /ColorSpace /DeviceCMYK`,r.data,false);
 }
 const catalog=reserve(),pages=reserve(),page=reserve();
 const drawing=await stream('',bytes(content.join('\n'))),photoId=await rasterObject(photo),profileId=await stream('/N 4',profile);
 const intent=obj(`<< /Type /OutputIntent /S /GTS_PDFX /OutputConditionIdentifier (FOGRA39) /OutputCondition (Offset coated paper - FOGRA39) /RegistryName (http://www.color.org) /Info (Coated FOGRA39 - ISO 12647-2:2004) /DestOutputProfile ${profileId} 0 R >>`);
 const now=new Date().toISOString().replace(/\.\d{3}Z$/,'Z'),date='D:'+now.replace(/[-:T]/g,''),uuid=crypto.randomUUID(),instance=crypto.randomUUID(),title='Affiche Hermine';
 const info=obj(`<< /Title (${title}) /Creator (Atelier affiches Hermine) /Producer (Atelier Hermine - Little CMS) /CreationDate (${date}) /ModDate (${date}) /Trapped /False >>`);
 const xmp=`<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:pdfxid="http://www.npes.org/pdfx/ns/id/" pdfxid:GTS_PDFXVersion="PDF/X-4"/>
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:format>application/pdf</dc:format><dc:title><rdf:Alt><rdf:li xml:lang="x-default">${title}</rdf:li></rdf:Alt></dc:title></rdf:Description>
<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmp:CreateDate="${now}" xmp:ModifyDate="${now}" xmp:MetadataDate="${now}" xmp:CreatorTool="Atelier affiches Hermine"/>
<rdf:Description rdf:about="" xmlns:pdf="http://ns.adobe.com/pdf/1.3/" pdf:Producer="Atelier Hermine - Little CMS" pdf:Trapped="False"/>
<rdf:Description rdf:about="" xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/" xmpMM:DocumentID="uuid:${uuid}" xmpMM:InstanceID="uuid:${instance}" xmpMM:VersionID="1" xmpMM:RenditionClass="default"/>
</rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>`;
 const metadata=await stream('/Type /Metadata /Subtype /XML',bytes(xmp),false),resources=[`/Photo ${photoId} 0 R`];
 for(const r of rasters){if(!['Hermine','Sarzeau','Partner'].includes(r.name))throw Error('Nom de logo invalide.');resources.push(`/${r.name} ${await rasterObject(r)} 0 R`);}
 const box=a=>'['+a.map(v=>n(v*pt)).join(' ')+']';
 put(catalog,`<< /Type /Catalog /Pages ${pages} 0 R /Metadata ${metadata} 0 R /OutputIntents [${intent} 0 R] >>`);
 put(pages,`<< /Type /Pages /Kids [${page} 0 R] /Count 1 >>`);
 put(page,`<< /Type /Page /Parent ${pages} 0 R /MediaBox ${box([0,0,W,H])} /TrimBox ${box([T,T,T+pw,T+height])} /BleedBox ${box([T-bleed,T-bleed,T+pw+bleed,T+height+bleed])} /Group << /Type /Group /S /Transparency /CS /DeviceCMYK /I true >> /Resources << /XObject << ${resources.join(' ')} >> >> /Contents ${drawing} 0 R >>`);
 const chunks=[new Uint8Array([37,80,68,70,45,49,46,54,10,37,226,227,207,211,10])];let len=chunks[0].length;const offsets=[0];
 objects.forEach((o,i)=>{if(!o)throw Error('Objet PDF incomplet.');offsets.push(len);const head=bytes(`${i+1} 0 obj\n`),tail=bytes('\nendobj\n');chunks.push(head,o,tail);len+=head.length+o.length+tail.length;});
 const xref=len,id=uuid.replaceAll('-','');chunks.push(bytes('xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n'+offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objects.length+1} /Root ${catalog} 0 R /Info ${info} 0 R /ID [<${id}><${instance.replaceAll('-','')}>] >>\nstartxref\n${xref}\n%%EOF\n`));
 return new Blob(chunks,{type:'application/pdf'});
}

export function dragPhoto(start,rect,dx,dy){const clipHeight=photoHeight(start)+4;const overflowX=Math.max(0,rect.w-posterWidth(start)-8),overflowY=Math.max(0,rect.h-clipHeight);const clamp=v=>Math.min(100,Math.max(0,v));return {panX:overflowX>.001?clamp(start.panX-dx/overflowX*100):start.panX,panY:overflowY>.001?clamp(start.panY-dy/overflowY*100):start.panY};}

export const expoPresets={
 'expo-michelon':{startDate:'2025-12-02',endDate:'2026-01-24',title:'Hors les Murs',expoDetails:'Photographies\nDaniel Michelon',period:'du 2 déc. au 24 janvier 2026',logo:'none',imageHeight:465},
 'expo-prigent':{startDate:'2026-01-31',endDate:'2026-02-28',title:'Andrée Prigent',panY:0,expoDetails:'Illustrations',period:'du 31 jan. au 28 fév. 2026',logo:'none',imageHeight:465,partner:'assets/expo-partner.png'},
 'expo-pouplain':{startDate:'2026-03-03',endDate:'2026-03-28',title:'Cat Pouplain',expoDetails:'Dessins',period:'du 3 au 28 mars 2026',logo:'none',imageHeight:470},
 'expo-laurence':{startDate:'2026-03-31',endDate:'2026-04-25',title:'Laurence HB',expoDetails:'Gravures',period:'du 31 mars au 25 avril 2026',logo:'white',imageHeight:475},
 'expo-lienard':{startDate:'2026-08-04',endDate:'2026-08-28',title:'Sarzeau en\naquarelles',expoDetails:'par Joëlle Liénard\nde l’association La Maison Forte',period:'du 4 au 28 août 2026',logo:'white',imageHeight:443}
};
export const expoInitial={...initial,kind:'expo',...expoPresets['expo-michelon'],titleSize:21.16,dateSize:10.58,partner:'',venue:'espace culturel l’hermine',address:'rue du Père Coudrin\n56370 Sarzeau',info:'02 97 48 29 40',credit:'',logoCustomX:10,logoCustomY:8};
function expoLayout(s,font){const texts=[],notices=[];const add=(key,text,y,size,max=182,x=8)=>{if(!text)return;const ordinal=key==='Période',fit=Math.min(size,max/Math.max(textWidth(text,font,ordinal),.01));if(fit<3)throw Error('Texte trop long : '+key);if(fit<size-.1)notices.push(key+' : taille ajustée.');texts.push({key,text,size:fit,ops:textOps(text,font,fit,x,y,ordinal)});};
 const titles=s.title.split('\n'),details=s.expoDetails.split('\n').filter(Boolean),ph=photoHeight(s);
 if(titles.length>2)throw Error('Le titre doit tenir sur deux lignes au maximum.');if(details.length>3)throw Error('La description doit tenir sur trois lignes au maximum.');
 let y=ph+25;for(const line of titles){add('Titre',line,y,+s.titleSize);y+=25;}y+=1;
 for(const line of details){add('Description',line,y,10.58);y+=12;}
 add('Période',expoPeriod(s),y,+s.dateSize);if(y>552)throw Error('Le texte rejoint les coordonnées : réduisez la hauteur de l’image ou le nombre de lignes.');
 add('Lieu',s.venue,571,6.35,142);let lines=s.address.split('\n');if(lines.length>2)throw Error('Deux lignes maximum pour l’adresse.');lines.forEach((t,i)=>add('Adresse',t,578+i*7,6.35,105));add('Téléphone',s.info,592,6.35,105);
 add('Crédit image',s.credit,ph-3,3.1,180);return {texts,notices};}

export function expoPeriod(s){const parseDate=value=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))throw Error('Choisissez les dates de début et de fin.');const d=new Date(value+'T12:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Date incorrecte.');return d;};const a=parseDate(s.startDate),b=parseDate(s.endDate);if(b<a)throw Error('La date de fin doit être égale ou postérieure à la date de début.');const fmt=(d,options)=>frenchDate(d,{timeZone:'UTC',...options});const full={day:'numeric',month:'long',year:'numeric'};if(s.startDate===s.endDate)return 'le '+fmt(a,full);let first=a.getUTCFullYear()!==b.getUTCFullYear()?full:a.getUTCMonth()!==b.getUTCMonth()?{day:'numeric',month:'short'}:{day:'numeric'};return 'du '+fmt(a,first)+' au '+fmt(b,full);}

// Separate A3 composition for recurring meetings and convivial events.
export const rendezvousInitial={kind:'rendezvous-a3',title:'La p’tite bouffe de l’Hermine',subtitle:'',
 description:'L’équipe de l’Hermine vous convie à venir échanger de manière informelle des spectacles, expositions, actions culturelles ou autres, autour d’un repas sur l’heure de midi.',
 invitation:'Apportez votre pique-nique, on vous offre le café !',date:'2026-12-11',time:'12:30',
 prices:'Entrée libre',venue:'espace culturel l’hermine',address:'rue du Père Coudrin / 56370 Sarzeau',
 credit:'',logo:'white',logoPosition:'left',logoCustomX:13.72,logoCustomY:14.54,
 zoom:1,panX:50,panY:50,titleSize:16.9333,dateSize:16.9333,bodySize:8.4667};
presets['ptite-bouffe']={...rendezvousInitial};
export function rendezvousLayout(s,font){
 const texts=[],notices=[],left=20,maxWidth=257;
 function add(key,value,y,size,max=maxWidth,x=left,min=4){
  const text=String(value||'').trim();if(!text)return;
  const ordinal=key==='Date',fit=Math.min(size,max/Math.max(textWidth(text,font,ordinal),.01));
  if(fit<min)throw Error(key+' trop long : raccourcissez le texte.');
  if(fit<size-.05)notices.push(key+' : taille ajustée automatiquement.');
  texts.push({key,text,size:fit,ops:textOps(text,font,fit,x,y,ordinal)});
 }
 const title = s.title.trim();
 const subtitle = s.subtitle?.trim() || '';
 if (/[\r\n]/.test(s.title)) throw Error('Le titre doit tenir sur une ligne dans ce modèle.');
 if (/[\r\n]/.test(subtitle)) throw Error('Le sous-titre doit tenir sur une ligne dans ce modèle.');
 const titleBaseline = rendezvousPhotoHeight(s) + 28.5;
 if (subtitle) {
  const longestLine = Math.max(textWidth(title,font),textWidth(subtitle,font),.01);
  const headingSize = Math.min(+s.titleSize,maxWidth/longestLine);
  if (headingSize < 8) throw Error('Le titre ou le sous-titre est trop long. Raccourcissez la ligne la plus longue.');
  if (headingSize < +s.titleSize-.05) notices.push('Titre et sous-titre ajustés à la même taille.');
  add('Titre',title,titleBaseline,headingSize,maxWidth,left,8);
  add('Sous-titre',subtitle,296.5,headingSize,maxWidth,left,8);
 } else {
  add('Titre',title,titleBaseline,+s.titleSize,maxWidth,left,8);
 }
 function wrap(value,size){return String(value||'').split('\n').flatMap(paragraph=>{
  const lines=[];let line='';for(const word of paragraph.trim().split(/\s+/).filter(Boolean)){
   if(textWidth(word,font)*size>maxWidth)return null;
   const next=line?line+' '+word:word;if(line&&textWidth(next,font)*size>maxWidth){lines.push(line);line=word;}else line=next;
  }if(line)lines.push(line);else lines.push('');return lines;
 });}
 let size=+s.bodySize,lines;
 for(;size>=6;size-=.15){lines=wrap(s.description,size);if(!lines.includes(null)&&310+(lines.length-1)*size*1.134<=335.5)break;}
 if(size<6)throw Error('Le texte de présentation est trop long. Raccourcissez-le pour conserver la lisibilité.');
 if(size<+s.bodySize-.05)notices.push('Présentation : taille ajustée automatiquement.');
 lines.forEach((line,i)=>add('Présentation',line,310+i*size*1.134,size));
 add('Invitation',s.invitation,349.5,8.4667,maxWidth,left,5.5);
 add('Date',dateLabel(s),369,+s.dateSize,maxWidth,left,9);
 add('Accès',s.prices,390,5.2917,205);
 add('Lieu',s.venue,396.5,5.2917,205);
 add('Adresse',s.address,403,4.9389,205);
 const credit=String(s.credit||'').trim();add('Crédit photo',credit,rendezvousPhotoHeight(s)+5,2.4,140,277-Math.min(140,textWidth(credit,font)*2.4),2);
 return {texts,notices};
}
