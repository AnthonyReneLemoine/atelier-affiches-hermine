// Export settings supplied from the user's InDesign training, 7 October 2026.
export const printSettings=Object.freeze({colorPPI:300,colorThreshold:450,monoPPI:1200,monoThreshold:1800,bleed:4,markOffset:2.117,markWeight:.25});
export function exportPPI(ppi,monochrome=false){
 if(!Number.isFinite(ppi)||ppi<=0)throw Error('Résolution de l’image invalide.');
 return ppi>(monochrome?printSettings.monoThreshold:printSettings.colorThreshold)?(monochrome?printSettings.monoPPI:printSettings.colorPPI):ppi;
}
function cubic(x){x=Math.abs(x);return x<1?1.5*x*x*x-2.5*x*x+1:x<2?-.5*x*x*x+2.5*x*x-4*x+2:0;}
function contributions(count,sourceCount,origin,span){
 const step=sourceCount/span,filter=Math.max(1,step),radius=2*filter,result=[];
 for(let i=0;i<count;i++){
  const center=(i+.5-origin)*step-.5,first=Math.ceil(center-radius),last=Math.floor(center+radius),indices=[],weights=[];let sum=0;
  for(let k=first;k<=last;k++){const weight=cubic((center-k)/filter);if(!weight)continue;indices.push(Math.max(0,Math.min(sourceCount-1,k)));weights.push(weight);sum+=weight;}
  result.push({indices,weights:weights.map(w=>w/sum)});
 }return result;
}
// Separable bicubic filtering with a widened kernel when reducing images.
// A small row cache avoids a full floating-point copy of large photographs.
export function resampleBicubic(source,width,height,rect={x:0,y:0,w:width,h:height}){
 const {data,width:sw,height:sh,channels}=source;
 if(data.length!==sw*sh*channels||width<1||height<1||!Number.isFinite(rect.w)||!Number.isFinite(rect.h)||rect.w<=0||rect.h<=0)throw Error('Données image invalides.');
 if(width===sw&&height===sh&&rect.x===0&&rect.y===0&&rect.w===width&&rect.h===height)return new Uint8Array(data);
 const xs=contributions(width,sw,rect.x,rect.w),ys=contributions(height,sh,rect.y,rect.h),out=new Uint8Array(width*height*channels),cache=new Map(),lineLength=width*channels;
 for(let y=0;y<height;y++){
  const needed=new Set(ys[y].indices);for(const key of cache.keys())if(!needed.has(key))cache.delete(key);
  for(const row of needed)if(!cache.has(row)){
   const line=new Float32Array(lineLength),start=row*sw*channels;
   for(let x=0;x<width;x++){const {indices,weights}=xs[x];for(let j=0;j<indices.length;j++){const at=start+indices[j]*channels,w=weights[j];for(let c=0;c<channels;c++)line[x*channels+c]+=data[at+c]*w;}}
   cache.set(row,line);
  }
  const line=new Float32Array(lineLength);for(let j=0;j<ys[y].indices.length;j++){const row=cache.get(ys[y].indices[j]),weight=ys[y].weights[j];for(let k=0;k<lineLength;k++)line[k]+=row[k]*weight;}
  for(let k=0;k<lineLength;k++)out[y*lineLength+k]=Math.max(0,Math.min(255,Math.round(line[k])));
 }return out;
}
export function rasterDimensions(source,box){
 const ppi=Math.min(source.width/box.w,source.height/box.h)*25.4,output=exportPPI(ppi,source.monochrome),ratio=output/ppi;
 return {width:Math.max(1,Math.round(source.width*ratio)),height:Math.max(1,Math.round(source.height*ratio))};
}
export function resizeRaster(source,box){
 const {width,height}=rasterDimensions(source,box);
 const alpha=source.alpha?resampleBicubic({...source,data:source.alpha,channels:1},width,height):undefined;
 let data;
 if(alpha&&(width!==source.width||height!==source.height)){
  const premultiplied=new Uint8Array(source.data.length);
  for(let i=0;i<source.alpha.length;i++)for(let c=0;c<source.channels;c++)premultiplied[i*source.channels+c]=Math.round(source.data[i*source.channels+c]*source.alpha[i]/255);
  data=resampleBicubic({...source,data:premultiplied},width,height);
  for(let i=0;i<alpha.length;i++)for(let c=0;c<source.channels;c++)data[i*source.channels+c]=alpha[i]?Math.min(255,Math.round(data[i*source.channels+c]*255/alpha[i])):0;
 }else data=resampleBicubic(source,width,height);
 return {...source,width,height,data,alpha,box};
}
