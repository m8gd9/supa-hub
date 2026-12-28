import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {render} from './render.js';

const root = '.local/release';
for (const site of ['home','cobalt']) {
  const dir = `${root}/${site}`;
  mkdirSync(dir, {recursive:true});
  const template = readFileSync(`apps/${site}/index.html`,'utf8');
  writeFileSync(`${dir}/index.html`,site==='home' ? render(template) : template);
  for (const font of ['inter-latin.woff2','inter-cyrillic.woff2']) {
    copyFileSync(`apps/home/${font}`,`${dir}/${font}`);
  }
}
for (const name of ['404.html','catalog.css','catalog.js','supa-network.css','supa-orbit.css','orbit-icons.woff2']) {
  copyFileSync(`apps/home/${name}`,`${root}/home/${name}`);
}
for (const name of ['style.css','app.js']) copyFileSync(`apps/cobalt/${name}`,`${root}/cobalt/${name}`);
