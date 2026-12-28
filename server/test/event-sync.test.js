import test from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';

test('Android role codes synchronize all four events and update state', async (t) => {
  const app = buildServer({ dbPath: ':memory:', capacity: 10, logger: false });
  t.after(() => app.close());
  const sequence = [
    ['ENTRY_GATE', 'COMPOUND_IN', 1, 0],
    ['PARKING_ENTRY', 'PARKING_IN', 1, 1],
    ['PARKING_EXIT', 'PARKING_OUT', 1, 0],
    ['EXIT_GATE', 'COMPOUND_OUT', 0, 0],
  ];
  for (const [index, [deviceRole, eventType, insideCompound, occupied]] of sequence.entries()) {
    const payload = { eventId: String(index + 1), plate: 'KL07AB1234', eventType, deviceRole, timestamp: index + 1 };
    const response = await app.inject({ method: 'POST', url: '/api/v1/events', payload });
    assert.equal(response.statusCode, 201, response.body);
    const state = (await app.inject({ method: 'GET', url: '/api/v1/status' })).json();
    assert.equal(state.insideCompound, insideCompound);
    assert.equal(state.occupied, occupied);
  }
});

test('mismatched roles are rejected and old matching roles remain compatible', async (t) => {
  const app = buildServer({ dbPath: ':memory:', logger: false });
  t.after(() => app.close());
  const payload = { eventId: 'a', plate: 'KL07AB1234', eventType: 'COMPOUND_IN', timestamp: 100 };
  const post = (deviceRole) => app.inject({ method: 'POST', url: '/api/v1/events', payload: { ...payload, deviceRole } });
  assert.equal((await post('EXIT_GATE')).statusCode, 400);
  assert.equal((await post('unrecognized')).statusCode, 400);
  assert.equal((await post('COMPOUND_IN')).statusCode, 201);
  assert.equal((await post('COMPOUND_IN')).json().duplicate, true);
});
