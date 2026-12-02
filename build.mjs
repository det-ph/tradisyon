import {mkdir, readFile, writeFile} from 'node:fs/promises';
const assets = {};
for (const [name,type] of [['site.css','text/css'],['booking.js','text/javascript'],['admin.js','text/javascript'],['images/adobo.webp','image/webp'],['images/sisig.webp','image/webp'],['images/halo.webp','image/webp']]) {
  const image = type.startsWith('image/');
  assets['/'+name] = {type,image,body:await readFile('src/'+name,image?'base64':'utf8')};
}
await mkdir('dist/server',{recursive:true});
await writeFile('dist/server/index.js','const assets = '+JSON.stringify(assets)+';\n'+await readFile('src/worker.mjs','utf8'));
