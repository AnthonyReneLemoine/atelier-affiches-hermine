import fs from 'node:fs/promises';
// Existing static sources are kept in web/. Hosting serves dist/client assets.
await fs.rm('dist',{recursive:true,force:true});
await fs.mkdir('dist/server',{recursive:true});await fs.cp('web','dist/client',{recursive:true});
const pages={};for(const name of ['index.html','spectacles-ateliers-a3.html','rendez-vous.html','expositions.html','logos-polices.html','sauvegardes.html'])pages['/'+name]=await fs.readFile('web/'+name,'utf8');
await fs.writeFile('dist/server/pages.mjs','export default '+JSON.stringify(pages)+';');await fs.copyFile('worker/index.mjs','dist/server/index.js');
await fs.copyFile('worker/saves.mjs','dist/server/saves.mjs');
await fs.mkdir('dist/.openai',{recursive:true});await fs.copyFile('.openai/hosting.json','dist/.openai/hosting.json');
