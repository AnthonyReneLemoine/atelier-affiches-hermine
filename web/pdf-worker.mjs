import {decodeCMYK,convertCMYK,sampleCMYK} from './cmyk-photo.mjs';
import {makeCMYK,makePDF,posterWidth,photoHeight} from './engine.mjs';
self.onmessage=async e=>{try{const r=await fetch('assets/coated-fogra39.icc');if(!r.ok)throw Error('Profil CMJN introuvable.');const profile=new Uint8Array(await r.arrayBuffer());let cmyk=await makeCMYK(e.data.rgb,profile);
if(e.data.cmykJPEG){
 const photo=await decodeCMYK(e.data.cmykJPEG);photo.data=await convertCMYK(photo.data,photo.profile,profile);
 const {width,height,photoRect:r,photoAlpha}=e.data,sx=width/(posterWidth(e.data.state)+8),sy=height/(photoHeight(e.data.state)+4);
 const original=sampleCMYK(photo,width,height,{x:(r.x+4)*sx,y:(r.y+4)*sy,w:r.w*sx,h:r.h*sy});
 for(let i=0;i<photoAlpha.length;i++){const a=photoAlpha[i]/255;for(let c=0;c<4;c++)original[i*4+c]=Math.round(original[i*4+c]*(1-a)+cmyk[i*4+c]*a);}cmyk=original;
}const partnerCMYK=e.data.partnerRgb?await makeCMYK(e.data.partnerRgb,profile):undefined;let sarzeauRaster=e.data.sarzeauRaster;if(sarzeauRaster){const cmyk=await makeCMYK(sarzeauRaster.rgb,profile),bg=e.data.state.kind==='expo'?[0,115,255,0]:[0,0,255,0];for(let i=0;i<sarzeauRaster.alpha.length;i++){const a=sarzeauRaster.alpha[i]/255;for(let j=0;j<4;j++)cmyk[i*4+j]=Math.round(cmyk[i*4+j]*a+bg[j]*(1-a));}sarzeauRaster={...sarzeauRaster,cmyk};}const blob=await makePDF({...e.data,profile,cmyk,partnerCMYK,sarzeauRaster});self.postMessage({blob});}catch(e){self.postMessage({error:e.message});}};
