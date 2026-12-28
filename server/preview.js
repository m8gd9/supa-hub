import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {status} from './status.js';
import {render} from './render.js';
import {prepare,deliver} from './media.js';
import {config} from './config.js';

const types = {html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',woff2:'font/woff2'};
const fonts = ['inter-latin.woff2','inter-cyrillic.woff2'];
const assets = {
  home:['index.html','404.html','supa-network.css','supa-orbit.css','orbit-icons.woff2','catalog.js','catalog.css'],
  cobalt:['index.html','style.css','app.js']
};
const json = (res, code, payload) => {
  res.writeHead(code, {'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(payload));
};
const gateway = process.argv.includes('--gateway');
let windowStart = 0, calls = 0;
async function cobalt(req,res) {
  const headers = {accept:'application/json'};
  let body;
  if (req.method === 'POST') {
    if (req.headers.origin !== (gateway ? config.cobaltPublicOrigin : `http://${req.headers.host}`) || req.headers['content-type']?.split(';')[0] !== 'application/json')
      return json(res,403,{status:'error',error:{code:'origin'}});
    if (Date.now() - windowStart >= 60000) {windowStart = Date.now(); calls = 0;}
    if (++calls > 20) return json(res,429,{status:'error',error:{code:'error.api.rate_exceeded'}});
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      if ((size += chunk.length) > 8192) return json(res,413,{status:'error',error:{code:'size'}});
      chunks.push(chunk);
    }
    try {
      const input = JSON.parse(Buffer.concat(chunks).toString());
      const link = new URL(input.url);
      if (!['http:','https:'].includes(link.protocol) || link.username || link.password) throw Error();
      const fields = ['url','downloadMode','audioFormat','audioBitrate','videoQuality','filenameStyle','localProcessing','alwaysProxy','disableMetadata','convertGif','youtubeVideoCodec','youtubeVideoContainer'];
      body = JSON.stringify(Object.fromEntries(fields.filter(k=>Object.hasOwn(input,k)).map(k=>[k,input[k]])));
    } catch {return json(res,400,{status:'error',error:{code:'error.api.link.invalid'}});}
    headers['content-type'] = 'application/json';
  }
  const upstream = await fetch(config.cobaltApiUrl + '/', {
    method:req.method, headers, body, redirect:'error', signal:AbortSignal.timeout(30000)
  });
  const result = await upstream.json();
  if (req.method==='POST' && result?.status==='tunnel') {
    try {return json(res,200,await prepare(result));}
    catch(e) {
      const code=e.message==='empty'?'empty':e.message==='busy'?'busy':'unavailable';
      return json(res,code==='busy'?429:502,{status:'error',error:{code:`transfer.${code}`}});
    }
  }
  json(res,upstream.status,req.method === 'GET' ? {cobalt:{version:result.cobalt.version,services:result.cobalt.services}} : result);
}

const sites = gateway ? [['cobalt',config.ports.gateway]] : process.argv.includes('--media') ? [['cobalt',config.ports.media]] : [['home',config.ports.home],['cobalt',config.ports.cobalt]];
for (const [site,port] of sites) {
  const server = createServer(async (req,res)=>{
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'self'; style-src 'self' ${site==='home'?"'unsafe-inline'":''}; img-src 'self' data: ${site==='cobalt'?'https:':''}; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`);
    if (gateway ? req.headers.host !== config.cobaltGatewayHost : ![`127.0.0.1:${port}`,`localhost:${port}`].includes(req.headers.host)) return json(res,403,{});
    const path = req.url.split('?')[0];
    const api = site === 'cobalt' && path === '/api/cobalt';
    if (!['HEAD','GET'].includes(req.method) && !(api && req.method === 'POST')) return json(res,405,{});
    try {
      if (path === '/health') return json(res,200,{ok:true});
      if (site==='cobalt' && req.method==='GET' && path.startsWith('/download/')) return await deliver(path.slice(10),res);
      if (site === 'home' && path === '/api/status') return json(res,200,await status());
      if (api) return await cobalt(req,res);
      if (gateway) return json(res,404,{});
      const name = path === '/' ? 'index.html' : path.slice(1);
      const shared = fonts.includes(name);
      if (!shared && !assets[site].includes(name)) return json(res,404,{});
      const file = readFileSync(new URL(`../apps/${shared?'home':site}/${name}`,import.meta.url));
      res.setHeader('Content-Type',types[name.split('.').at(-1)]);
      res.end(site === 'home' && name === 'index.html' ? render(file.toString()) : file);
    } catch {json(res,502,{status:'error',error:{code:'upstream'}});}
  });
  server.listen(port,config.bindHost,()=>console.log(`${site} http://${config.bindHost}:${port}`));
}
