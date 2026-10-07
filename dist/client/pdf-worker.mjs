import {decodeCMYK,convertCMYK} from './cmyk-photo.mjs';
import {makeCMYK,makePDF,posterWidth,photoHeight,photoRect} from './engine.mjs';
import {resampleBicubic,resizeRaster,exportPPI} from './print-raster.mjs';

self.onmessage=async({data:input})=>{try{
 const response=await fetch('assets/coated-fogra39.icc');if(!response.ok)throw Error('Profil CMJN introuvable.');
 const profile=new Uint8Array(await response.arrayBuffer());
 let source=input.photo;
 if(source.jpeg){source=await decodeCMYK(source.jpeg);source={...source,channels:4};}
 const rect=photoRect(input.state,source.width,source.height),ppi=exportPPI(rect.ppi,source.monochrome),wmm=posterWidth(input.state)+8,hmm=photoHeight(input.state)+4;
 const width=Math.max(1,Math.round(wmm*ppi/25.4)),height=Math.max(1,Math.round(hmm*ppi/25.4));
 let pixels=resampleBicubic(source,width,height,{x:(rect.x+4)*width/wmm,y:(rect.y+4)*height/hmm,w:rect.w*width/wmm,h:rect.h*height/hmm});
 if(source.channels===4)pixels=await convertCMYK(pixels,source.profile,profile);
 else if(!source.monochrome)pixels=await makeCMYK(pixels,profile);
 const photo={data:pixels,width,height,monochrome:!!source.monochrome};
 const rasters=[];
 for(const item of input.rasters||[]){const raster=resizeRaster(item,item.box);if(!raster.monochrome)raster.data=await makeCMYK(raster.data,profile);rasters.push(raster);}
 const blob=await makePDF({...input,profile,photo,rasters});self.postMessage({blob});
}catch(error){self.postMessage({error:error.message});}};
