// Local preview uses the actual Worker routes and an in-memory R2 adapter.
// Production storage is never accessed by this development server.
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
await import('./build.mjs');
const {default:worker}=await import('../dist/server/index.js');
const objects=new Map();let version=0;
const BUCKET={
 async get(key){const o=objects.get(key);return o?{...o,body:o.value,text:async()=>typeof o.value==='string'?o.value:new TextDecoder().decode(o.value)}:null;},
 async head(key){return objects.get(key)||null;},
 async put(key,value,options={}){const old=objects.get(key),cond=options.onlyIf;
  if(cond?.etagDoesNotMatch==='*'&&old||cond?.etagMatches&&cond.etagMatches!==old?.etag)return null;
  const o={value,etag:String(++version),customMetadata:options.customMetadata,httpMetadata:options.httpMetadata};objects.set(key,o);return o;
 },
 async delete(key){objects.delete(key);},
 async list({prefix}){return {objects:[...objects].filter(([key])=>key.startsWith(prefix)).map(([key,o])=>({key,...o})),truncated:false};}
};
const root=path.resolve('dist/client');
const mime={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.otf':'font/otf','.wasm':'application/wasm','.icc':'application/octet-stream'};
const ASSETS={async fetch(request){let name=decodeURIComponent(new URL(request.url).pathname);if(!path.extname(name))name+='.html';const file=path.resolve(root,'.'+name);if(!file.startsWith(root+path.sep))return new Response('Introuvable',{status:404});try{return new Response(await fs.readFile(file),{headers:{'Content-Type':mime[path.extname(file)]||'application/octet-stream'}});}catch{return new Response('Introuvable',{status:404});}}};
const argument=name=>{const i=process.argv.indexOf(name);return i<0?undefined:process.argv[i+1];};
const port=Number(argument('--port')||process.env.PORT||5173);
http.createServer(async(req,res)=>{try{const data=[];for await(const chunk of req)data.push(chunk);const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(data)}:{})});const response=await worker.fetch(request,{BUCKET,ASSETS});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}catch(error){console.error(error);res.writeHead(500);res.end('Erreur de prévisualisation');}}).listen(port,'0.0.0.0',()=>console.log(`Local: http://localhost:${port}`));
