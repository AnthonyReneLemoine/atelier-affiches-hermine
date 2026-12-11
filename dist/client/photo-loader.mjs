import {jpegInfo} from './cmyk-photo.mjs';
const decodeImage=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Impossible de lire cette photo.'));image.src=src;});
export async function loadPhoto(src){
 const response=await fetch(src);if(!response.ok)throw Error('Photo indisponible.');const jpeg=new Uint8Array(await response.arrayBuffer()),info=jpegInfo(jpeg);
 if(info?.components!==4)return decodeImage(src);
 const worker=new Worker(new URL('./cmyk-worker.mjs',import.meta.url),{type:'module'});
 const preview=await new Promise((resolve,reject)=>{worker.onmessage=({data})=>{worker.terminate();data.error?reject(Error(data.error)):resolve(data);};worker.onerror=e=>{worker.terminate();reject(Error(e.message||'Lecture de la photo CMJN impossible.'));};worker.postMessage({jpeg});});
 const canvas=document.createElement('canvas');canvas.width=preview.width;canvas.height=preview.height;const context=canvas.getContext('2d',{colorSpace:'srgb'}),pixels=context.createImageData(preview.width,preview.height);
 for(let i=0,j=0;i<pixels.data.length;i+=4){pixels.data[i]=preview.rgb[j++];pixels.data[i+1]=preview.rgb[j++];pixels.data[i+2]=preview.rgb[j++];pixels.data[i+3]=255;}context.putImageData(pixels,0,0);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('Aperçu CMJN indisponible.');const previewURL=URL.createObjectURL(blob);
 try{const image=await decodeImage(previewURL);image.width=preview.sourceWidth;image.height=preview.sourceHeight;image.cmykJPEG=jpeg;image.previewURL=previewURL;return image;}catch(e){URL.revokeObjectURL(previewURL);throw e;}
}
export function releasePhoto(image){if(image?.previewURL)URL.revokeObjectURL(image.previewURL);}
