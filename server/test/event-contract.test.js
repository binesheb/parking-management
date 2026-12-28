import test from 'node:test';
import assert from 'node:assert/strict';
import { roleMatchesEvent } from '../src/event-contract.js';

const androidRoles = [
  ['ENTRY_GATE', 'COMPOUND_IN'],
  ['EXIT_GATE', 'COMPOUND_OUT'],
  ['PARKING_ENTRY', 'PARKING_IN'],
  ['PARKING_EXIT', 'PARKING_OUT'],
];

test('each Android role maps only to its matching event', () => {
  for (const [role, event] of androidRoles) {
    assert.equal(roleMatchesEvent(role, event), true);
    assert.equal(roleMatchesEvent(event, event), true);
    for (const [, other] of androidRoles) {
      if (event !== other) assert.equal(roleMatchesEvent(role, other), false);
    }
  }
  assert.equal(roleMatchesEvent('UNKNOWN', 'COMPOUND_IN'), false);
  assert.equal(roleMatchesEvent('__proto__', 'COMPOUND_IN'), false);
});
