import { randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import { Readable } from 'node:stream';
import { config } from './config.js';

// Keep only the first chunk and the upstream stream while the browser starts saving.
const tickets = new Map();
let active = 0;
const limit = 4;

export async function prepare(result, request = fetch) {
  if (result?.status !== 'tunnel') return result;
  const link = new URL(result.url);
  if (link.origin !== config.cobaltPublicOrigin || link.pathname !== '/tunnel') {
    throw Error('unexpected upstream');
  }
  if (active >= limit) throw Error('busy');
  active++;
  const controller = new AbortController();
  const timeout = setTimeout(()=>controller.abort(), 20000);
  try {
    const stream = await request(`${config.cobaltApiUrl}/tunnel${link.search}`,{
      redirect:'error', signal:controller.signal
    });
    const type = stream.headers.get('content-type')?.split(';')[0] || 'application/octet-stream';
    if (!stream.ok || !stream.body) throw Error('upstream');
    const reader = stream.body.getReader();
    const first = await reader.read();
    if (first.done || !first.value?.byteLength) throw Error('empty');
    if (!/^(video|image|audio)\/[\w.+-]+$|^application\/octet-stream$/.test(type)) throw Error('media');
    const id = randomUUID();
    const filename = String(result.filename || 'media').replace(/[\x00-\x1f/\\]/g,'_').slice(0,200);
    const encoded = encodeURIComponent(filename.toWellFormed());
    const expiry = setTimeout(()=>{
      if (tickets.delete(id)) {controller.abort(); active--;}
    }, 45000);
    expiry.unref();
    tickets.set(id,{reader,first,type,encoded,controller,expiry});
    return {status:'tunnel',url:`/download/${id}`,filename,verified:true};
  } catch (e) {
    controller.abort();
    active--;
    throw e;
  } finally {clearTimeout(timeout);}
}

export async function deliver(id,res) {
  const file = tickets.get(id);
  if (!file) {
    res.writeHead(410,{'Content-Type':'text/plain; charset=utf-8'});
    return res.end('Ссылка устарела. Начните скачивание заново.');
  }
  tickets.delete(id);
  clearTimeout(file.expiry);
  const {controller,reader,type,encoded,first} = file;
  const stop = ()=>controller.abort();
  res.once('close',stop);
  const timer = setTimeout(stop,15*60*1000);
  try {
    res.writeHead(200, {
      'Content-Type':type, 'Cache-Control':'private, no-store',
      'Content-Disposition':`attachment; filename="media"; filename*=UTF-8''${encoded}`,
      'X-Content-Type-Options':'nosniff'
    });
    async function* chunks(){
      yield first.value;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) return;
        yield chunk.value;
      }
    }
    await pipeline(Readable.from(chunks()),res);
  } catch {res.destroy();}
  finally {clearTimeout(timer);stop();active--;}
}
