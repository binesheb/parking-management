// Android sends DeviceRole.code, which is distinct from the event type.
// Older integrations that used event names as their role remain accepted.
export const ROLE_EVENT_TYPES = Object.freeze({
  ENTRY_GATE: 'COMPOUND_IN',
  EXIT_GATE: 'COMPOUND_OUT',
  PARKING_ENTRY: 'PARKING_IN',
  PARKING_EXIT: 'PARKING_OUT',
  COMPOUND_IN: 'COMPOUND_IN',
  COMPOUND_OUT: 'COMPOUND_OUT',
  PARKING_IN: 'PARKING_IN',
  PARKING_OUT: 'PARKING_OUT',
});

export function roleMatchesEvent(deviceRole, eventType) {
  return Object.hasOwn(ROLE_EVENT_TYPES, deviceRole) &&
    ROLE_EVENT_TYPES[deviceRole] === eventType;
}
