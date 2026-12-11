import {cmykPreview} from './cmyk-photo.mjs';
self.onmessage=async({data})=>{try{const result=await cmykPreview(data.jpeg);self.postMessage(result,[result.rgb.buffer]);}catch(e){self.postMessage({error:e.message});}};
