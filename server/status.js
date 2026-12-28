import {config} from './config.js';

async function probe(target) {
  const res = await fetch(target.url, {
    signal: AbortSignal.timeout(Number(target.timeout) || 4500),
    redirect: 'error',
  });
  if (!res.ok) return false;
  if (target.mode === 'health') {
    const data = await res.json();
    return data?.ok === true;
  }
  return true;
}

export function summarize(results, now = Date.now()) {
  const states = {};
  for (const [host, result] of Object.entries(results)) {
    if (!result) continue;
    states[host] = {
      state: result.ok ? 'up' : 'down',
      time: result.time ?? now,
      source: result.source || 'HTTP',
    };
  }
  return states;
}

async function update() {
  const targets = config.statusTargets.filter(t => t && typeof t.host === 'string' && typeof t.url === 'string');
  const settled = await Promise.allSettled(targets.map(probe));
  const results = {};
  settled.forEach((r, i) => {
    const target = targets[i];
    results[target.host] = {
      ok: r.status === 'fulfilled' && r.value === true,
      time: Date.now(),
      source: target.source || (target.mode === 'health' ? 'Health check' : 'HTTPS'),
    };
  });
  return summarize(results);
}

let cache, until = 0;
export function status() {
  if (Date.now() >= until) {
    until = Date.now() + 45000;
    cache = update();
  }
  return cache;
}
