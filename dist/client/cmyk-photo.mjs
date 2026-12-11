import {instantiate,INTENT_RELATIVE_COLORIMETRIC,cmsFLAGS_BLACKPOINTCOMPENSATION} from './lcms.mjs';

const ascii=(data,start,end)=>String.fromCharCode(...data.subarray(start,end));
export function jpegInfo(data){
 if(data[0]!==255||data[1]!==216)return null;
 let width=0,height=0,components=0,orientation=1,adobe=false,iccCount=0;const parts=new Map();
 for(let p=2;p<data.length;){
  if(data[p++]!==255)throw Error('En-tête JPEG illisible.');while(data[p]===255)p++;
  const marker=data[p++];if(marker===218||marker===217)break;if(marker===1||(marker>=208&&marker<=215))continue;
  const length=(data[p]<<8)|data[p+1],start=p+2,end=p+length;if(length<2||end>data.length)throw Error('Fichier JPEG incomplet.');
  if([192,193,194].includes(marker)){height=(data[start+1]<<8)|data[start+2];width=(data[start+3]<<8)|data[start+4];components=data[start+5];}
  if(marker===238&&ascii(data,start,start+5)==='Adobe')adobe=true;
  if(marker===226&&ascii(data,start,start+12)==='ICC_PROFILE\0'){
   const index=data[start+12],count=data[start+13];if(!count||!index||index>count||parts.has(index)||(iccCount&&iccCount!==count))throw Error('Profil ICC JPEG incomplet.');
   iccCount=count;parts.set(index,data.slice(start+14,end));
  }
  if(marker===225&&ascii(data,start,start+6)==='Exif\0\0'){
   try{const v=new DataView(data.buffer,data.byteOffset+start+6,end-start-6),le=v.getUint16(0)===0x4949,off=v.getUint32(4,le),count=v.getUint16(off,le);
    for(let i=0;i<count;i++){const at=off+2+i*12;if(v.getUint16(at,le)===274){orientation=v.getUint16(at+8,le);break;}}
   }catch{throw Error('Orientation EXIF illisible.');}
  }
  p=end;
 }
 if(!width||!height||width*height>60000000)throw Error('Dimensions JPEG invalides ou supérieures à 60 millions de pixels.');
 let profile=null;if(iccCount){if(parts.size!==iccCount)throw Error('Profil ICC JPEG incomplet.');profile=new Uint8Array([...parts.values()].reduce((n,p)=>n+p.length,0));let at=0;for(let i=1;i<=iccCount;i++){profile.set(parts.get(i),at);at+=parts.get(i).length;}}
 return {width,height,components,orientation,adobe,profile};
}

let cmsPromise;
async function cms(wasmBinary){return cmsPromise??=instantiate(wasmBinary?{wasmBinary}:{locateFile:()=>new URL('./lcms.wasm',import.meta.url).href});}
export const sameProfile=(a,b)=>a?.length===b?.length&&a.every((v,i)=>v===b[i]);
export async function convertCMYK(data,sourceProfile,destinationProfile,wasmBinary){
 if(destinationProfile&&sameProfile(sourceProfile,destinationProfile))return new Uint8Array(data);
 const l=await cms(wasmBinary);let src,dst,tr;
 try{
  src=l.cmsOpenProfileFromMem(sourceProfile,sourceProfile.length);dst=destinationProfile?l.cmsOpenProfileFromMem(destinationProfile,destinationProfile.length):l.cmsCreate_sRGBProfile();
  if(!src||!dst)throw Error('Profil couleur illisible.');
  tr=l.cmsCreateTransform(src,l.cmsFormatterForColorspaceOfProfile(src,1,false),dst,l.cmsFormatterForColorspaceOfProfile(dst,1,false),INTENT_RELATIVE_COLORIMETRIC,cmsFLAGS_BLACKPOINTCOMPENSATION);
  if(!tr)throw Error('Conversion du profil CMJN impossible.');const channels=destinationProfile?4:3,out=new Uint8Array(data.length/4*channels);
  for(let at=0;at<data.length;at+=262144){const part=data.subarray(at,at+262144);out.set(l.cmsDoTransform(tr,part,part.length/4),at/4*channels);}return out;
 }finally{if(tr)l.cmsDeleteTransform(tr);if(src)l.cmsCloseProfile(src);if(dst)l.cmsCloseProfile(dst);}
}
export function orientCMYK(data,width,height,orientation){
 if(orientation===1)return {data,width,height};if(orientation<1||orientation>8)throw Error('Orientation EXIF inconnue.');
 const swap=orientation>=5,w=swap?height:width,h=swap?width:height,out=new Uint8Array(data.length);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const [sx,sy]=({2:[width-1-x,y],3:[width-1-x,height-1-y],4:[x,height-1-y],5:[y,x],6:[y,height-1-x],7:[width-1-y,height-1-x],8:[width-1-y,x]})[orientation];
  out.set(data.subarray((sy*width+sx)*4,(sy*width+sx)*4+4),(y*w+x)*4);
 }return {data:out,width:w,height:h};
}
export async function decodeCMYK(jpeg){
 const info=jpegInfo(jpeg);if(info?.components!==4)return null;
 if(!info.profile||info.profile.length<128||ascii(info.profile,16,20)!=='CMYK'||ascii(info.profile,36,40)!=='acsp')throw Error('Cette photo CMJN doit contenir son profil ICC. Réenregistrez-la avec le profil intégré.');
 const {JpegImage}=await import('./vendor/pdf.image_decoders.mjs');const decoder=new JpegImage();decoder.parse(jpeg);
 const data=decoder.getData({width:info.width,height:info.height,forceRGB:false,isSourcePDF:!info.adobe});
 return {...orientCMYK(data,info.width,info.height,info.orientation),profile:info.profile};
}
// Resample the four ink channels directly; never pass CMYK photo pixels through RGB.
export function sampleCMYK(photo,width,height,rect={x:0,y:0,w:width,h:height},offset=0){
 const out=new Uint8Array(width*height*4),{data,width:sw,height:sh}=photo;
 for(let y=0;y<height;y++){
  const sy=Math.max(0,Math.min(sh-1,((y+.5-offset-rect.y)/rect.h)*sh-.5)),y0=Math.floor(sy),y1=Math.min(sh-1,y0+1),fy=sy-y0;
  for(let x=0;x<width;x++){
   const sx=Math.max(0,Math.min(sw-1,((x+.5-offset-rect.x)/rect.w)*sw-.5)),x0=Math.floor(sx),x1=Math.min(sw-1,x0+1),fx=sx-x0,at=(y*width+x)*4;
   for(let c=0;c<4;c++)out[at+c]=Math.round((data[(y0*sw+x0)*4+c]*(1-fx)+data[(y0*sw+x1)*4+c]*fx)*(1-fy)+(data[(y1*sw+x0)*4+c]*(1-fx)+data[(y1*sw+x1)*4+c]*fx)*fy);
  }
 }return out;
}
export async function cmykPreview(jpeg,wasmBinary){
 const photo=await decodeCMYK(jpeg),scale=Math.min(1,1600/Math.max(photo.width,photo.height)),width=Math.max(1,Math.round(photo.width*scale)),height=Math.max(1,Math.round(photo.height*scale));
 const pixels=sampleCMYK(photo,width,height),rgb=await convertCMYK(pixels,photo.profile,null,wasmBinary);
 return {rgb,width,height,sourceWidth:photo.width,sourceHeight:photo.height};
}
