import {createServer} from 'node:http';
import {status} from './status.js';
import {config} from './config.js';

createServer(async (req,res)=>{
  if (!['GET','HEAD'].includes(req.method) || req.url.split('?')[0]!=='/api/status') {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader('content-type','application/json; charset=utf-8');
  res.setHeader('cache-control','no-store');
  res.setHeader('x-content-type-options','nosniff');
  try { res.end(JSON.stringify(await status())); }
  catch { res.statusCode=503; res.end('{}'); }
}).listen(config.ports.status,config.bindHost);
