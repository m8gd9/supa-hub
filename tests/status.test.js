import test from 'node:test';
import assert from 'node:assert/strict';
import {summarize} from '../server/status.js';

test('summarize exposes only state, time and source', () => {
  const now = Date.parse('2026-12-17T10:00:00Z');
  const data = summarize({
    'one.example': {ok: true, time: now - 1000, source: 'Health check', secret: 'ignored'},
    'two.example': {ok: false, time: now - 2000, source: 'HTTPS'},
  }, now);
  assert.deepEqual(data, {
    'one.example': {state: 'up', time: now - 1000, source: 'Health check'},
    'two.example': {state: 'down', time: now - 2000, source: 'HTTPS'},
  });
  assert.ok(!JSON.stringify(data).includes('ignored'));
});
