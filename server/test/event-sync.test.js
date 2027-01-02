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


test('same-event retries are acknowledged but conflicting event IDs never mutate state', async (t) => {
  const app = buildServer({ dbPath: ':memory:', capacity: 10, logger: false });
  t.after(() => app.close());
  const payload = { eventId: 'stable-id', plate: 'KL07AB1234', eventType: 'COMPOUND_IN',
    deviceRole: 'ENTRY_GATE', timestamp: 100 };
  const post = (body) => app.inject({ method: 'POST', url: '/api/v1/events', payload: body });
  const created = await post(payload);
  assert.equal(created.statusCode, 201);
  const exact = await post(payload);
  assert.equal(exact.statusCode, 200);
  assert.equal(exact.json().duplicate, true);
  assert.equal(exact.json().id, created.json().id);
  const compatible = await post({ ...payload, plate: 'kl 07 ab 1234', deviceRole: 'COMPOUND_IN' });
  assert.equal(compatible.statusCode, 200);
  assert.equal(compatible.json().duplicate, true);
  for (const changed of [
    { ...payload, plate: 'KL07AB1235' },
    { ...payload, timestamp: 101 },
    { ...payload, eventType: 'COMPOUND_OUT', deviceRole: 'EXIT_GATE' },
  ]) {
    const conflict = await post(changed);
    assert.equal(conflict.statusCode, 409);
    assert.deepEqual(conflict.json(), { error: 'event_id_conflict' });
  }
  const events = (await app.inject({ method: 'GET', url: '/api/v1/events' })).json();
  assert.equal(events.length, 1);
  assert.equal(events[0].plate, payload.plate);
  assert.equal(events[0].timestamp, payload.timestamp);
  assert.equal(events[0].eventType, payload.eventType);
  const state = (await app.inject({ method: 'GET', url: '/api/v1/status' })).json();
  assert.equal(state.insideCompound, 1);
  assert.equal(state.occupied, 0);
});

test('event list validates malformed limits and preserves bounded integer queries', async (t) => {
  const app = buildServer({ dbPath: ':memory:', logger: false });
  t.after(() => app.close());
  for (let i = 1; i <= 3; i++) {
    const response = await app.inject({ method: 'POST', url: '/api/v1/events', payload: {
      eventId: 'list-' + i, plate: 'KL07AB1234', eventType: 'COMPOUND_IN',
      deviceRole: 'ENTRY_GATE', timestamp: i,
    } });
    assert.equal(response.statusCode, 201);
  }
  for (const query of ['abc', '1.5', '', '%20', 'Infinity', '9007199254740992', '1&limit=2']) {
    const invalid = await app.inject({ method: 'GET', url: '/api/v1/events?limit=' + query });
    assert.equal(invalid.statusCode, 400, query);
    assert.deepEqual(invalid.json(), { error: 'invalid_limit' });
  }
  for (const [query, expected] of [['', [3, 2, 1]], ['?limit=2', [3, 2]], ['?limit=0', [3]],
    ['?limit=-1', [3]], ['?limit=1001', [3, 2, 1]]]) {
    const response = await app.inject({ method: 'GET', url: '/api/v1/events' + query });
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json().map(e => e.timestamp), expected);
  }
});
