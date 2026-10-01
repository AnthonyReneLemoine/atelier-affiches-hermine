import {makeCMYK,makePDF} from './engine.mjs';
self.onmessage=async e=>{try{const r=await fetch('assets/coated-fogra39.icc');if(!r.ok)throw Error('Profil CMJN introuvable.');const profile=new Uint8Array(await r.arrayBuffer());const cmyk=await makeCMYK(e.data.rgb,profile);const blob=await makePDF({...e.data,profile,cmyk});self.postMessage({blob});}catch(e){self.postMessage({error:e.message});}};
