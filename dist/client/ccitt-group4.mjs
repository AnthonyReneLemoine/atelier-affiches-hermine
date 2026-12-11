import {whiteCodes,blackCodes} from './vendor/ccitt-codes.mjs';
// T.6 horizontal mode is valid on every line. Samples: 0 black, 255 white.
export function encodeGroup4(data,width,height){
 if(data.length!==width*height)throw Error('Image monochrome invalide.');
 const bytes=[];let byte=0,bits=0;
 function write(code){for(const bit of code){byte=(byte<<1)|(bit==='1'?1:0);if(++bits===8){bytes.push(byte);byte=bits=0;}}}
 function run(count,codes){while(count>=2560){write(codes[2560]);count-=2560;}if(count>=64){const makeup=Math.floor(count/64)*64;write(codes[makeup]);count-=makeup;}write(codes[count]);}
 for(let y=0;y<height;y++){let x=0;while(x<width){const start=x;while(x<width&&data[y*width+x]>=128)x++;const mid=x;while(x<width&&data[y*width+x]<128)x++;write('001');run(mid-start,whiteCodes);run(x-mid,blackCodes);}}
 write('000000000001000000000001');if(bits)bytes.push(byte<<(8-bits));return new Uint8Array(bytes);
}
