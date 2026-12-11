import {logoBox,logoSrc} from './brand-assets.mjs';
const loadImage=src=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(Error('Image ou logo indisponible.'));image.src=src;});
// Read native pixels once; all resizing is explicit and shared with the CMYK path.
export function readRaster(image,{opaque=false}={}){
 const width=image.naturalWidth||image.width,height=image.naturalHeight||image.height;
 if(width*height>60000000)throw Error('L’image dépasse 60 millions de pixels.');
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const context=canvas.getContext('2d',{colorSpace:'srgb',willReadFrequently:true});
 if(opaque){context.fillStyle='white';context.fillRect(0,0,width,height);}context.drawImage(image,0,0);
 const rgba=context.getImageData(0,0,width,height).data,data=new Uint8Array(width*height*3),alpha=opaque?undefined:new Uint8Array(width*height);let monochrome=true,transparent=false;
 for(let i=0,k=0,j=0;i<rgba.length;i+=4,k++,j+=3){data[j]=rgba[i];data[j+1]=rgba[i+1];data[j+2]=rgba[i+2];if(alpha){alpha[k]=rgba[i+3];if(rgba[i+3]!==255)transparent=true;}if((rgba[i]!==0&&rgba[i]!==255)||rgba[i]!==rgba[i+1]||rgba[i]!==rgba[i+2])monochrome=false;}
 canvas.width=canvas.height=1;
 if(monochrome&&!transparent){const gray=new Uint8Array(width*height);for(let i=0;i<gray.length;i++)gray[i]=data[i*3];return {data:gray,channels:1,width,height,monochrome};}
 return {data,channels:3,width,height,monochrome:false,alpha:transparent?alpha:undefined};
}
function fittedBox(image,box){const scale=Math.min(box.w/image.width,box.h/image.height),w=image.width*scale,h=image.height*scale;return {x:box.x+(box.w-w)/2,y:box.y+(box.h-h)/2,w,h};}
export async function prepareExportInput(image,state,assets,brand){
 const photo=image.cmykJPEG?{jpeg:image.cmykJPEG}:readRaster(image,{opaque:true}),rasters=[];
 async function add(name,src,box,clipPhoto=false){const image=await loadImage(src);rasters.push({...readRaster(image),name,box:fittedBox(image,box),clipPhoto});}
 if(state.logo!=='none'&&brand.hermine?.kind!=='vector')await add('Hermine',logoSrc(assets,state),logoBox(state,'hermine'),true);
 if(brand.sarzeau?.kind==='raster')await add('Sarzeau',brand.sarzeau.dataUrl,logoBox(state,'sarzeau'));
 if(state.kind==='expo'&&state.partner)await add('Partner',state.partner,{x:115,y:580,w:36,h:15});
 const transfer=[];if(photo.data)transfer.push(photo.data.buffer);for(const r of rasters){transfer.push(r.data.buffer);if(r.alpha)transfer.push(r.alpha.buffer);}
 return {photo,rasters,transfer};
}
