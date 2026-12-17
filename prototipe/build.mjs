import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
const r=f=>readFileSync(new URL(f,import.meta.url),'utf8');
const mods=readdirSync(new URL('modul/',import.meta.url)).filter(f=>f.endsWith('.js')).sort().map(f=>r('modul/'+f)).join('\n');
const js=r('data.js')+'\n'+r('base.js')+'\n'+mods+'\nrender();';
mkdirSync(new URL('dist/',import.meta.url),{recursive:true});
writeFileSync(new URL('dist/prototipe.html',import.meta.url),r('template.html').replace('/*CSS*/',()=>r('base.css')).replace('/*JS*/',()=>js));
console.log('ok',js.length);
