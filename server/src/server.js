import Fastify from 'fastify';
import { mkdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { roleMatchesEvent } from './event-contract.js';

export function buildServer({ dbPath = resolve(process.env.DB_PATH ?? './data/parking.sqlite'), capacity = Number(process.env.PARKING_CAPACITY ?? 0), logger = true } = {}) {
  if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
  const db = new DatabaseSync(dbPath);
  const CAPACITY = Math.max(0, capacity);

  db.exec(`CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT UNIQUE NOT NULL, plate TEXT NOT NULL, event_type TEXT NOT NULL, timestamp INTEGER NOT NULL, device_role TEXT NOT NULL, created_at INTEGER NOT NULL)`);
  const app = Fastify({ logger });
  app.addHook('onClose', async () => db.close());
  const normalize = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const validPlate = (plate) => /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{1,4}$/.test(plate);
  const events = () => db.prepare('SELECT id,event_id AS eventId,plate,event_type AS eventType,timestamp,device_role AS deviceRole FROM events ORDER BY timestamp ASC').all();
  const state = () => {
    const vehicles = new Map();
    for (const e of events()) {
      const v = vehicles.get(e.plate) ?? { plate: e.plate, insideCompound: false, insideParking: false, lastSeenAt: e.timestamp, lastEventType: e.eventType };
      v.lastSeenAt = e.timestamp; v.lastEventType = e.eventType;
      if (e.eventType === 'COMPOUND_IN') v.insideCompound = true;
      if (e.eventType === 'COMPOUND_OUT') { v.insideCompound = false; v.insideParking = false; }
      if (e.eventType === 'PARKING_IN' && v.insideCompound) v.insideParking = true;
      if (e.eventType === 'PARKING_OUT') v.insideParking = false;
      vehicles.set(e.plate, v);
    }
    const list = [...vehicles.values()];
    const parked = list.filter(v => v.insideParking).length;
    const compound = list.filter(v => v.insideCompound).length;
    return { capacity: CAPACITY, occupied: parked, free: CAPACITY ? Math.max(CAPACITY - parked, 0) : null, insideCompound: compound, vehicles: list.filter(v => v.insideCompound) };
  };

  app.get('/health', async () => ({ ok: true, service: 'parking-management-api', version: '0.3.0' }));
  app.post('/api/v1/events', async (request, reply) => {
    const b = request.body ?? {}; const eventId = String(b.eventId ?? ''); const plate = normalize(b.plate);
    const eventType = String(b.eventType ?? ''); const deviceRole = String(b.deviceRole ?? ''); const timestamp = Number(b.timestamp);
    if (!eventId || !validPlate(plate) || !roleMatchesEvent(deviceRole, eventType) || !Number.isFinite(timestamp)) return reply.code(400).send({ error: 'invalid_event' });
    const existing = db.prepare('SELECT id,plate,event_type,timestamp,device_role FROM events WHERE event_id=?').get(eventId);
    if (existing) {
      // A retry may use a compatible legacy role alias, but must represent the same event.
      // A conflicting ID is not an acknowledgement: the Android queue must retain it for review.
      const sameEvent = existing.plate === plate && existing.event_type === eventType &&
        Number(existing.timestamp) === timestamp && roleMatchesEvent(existing.device_role, eventType);
      if (!sameEvent) return reply.code(409).send({ error: 'event_id_conflict' });
      return reply.code(200).send({ id: Number(existing.id), eventId, duplicate: true });
    }
    if (eventType === 'PARKING_IN' && CAPACITY > 0 && state().occupied >= CAPACITY) return reply.code(409).send({ error: 'parking_full', capacity: CAPACITY });
    const r = db.prepare('INSERT INTO events(event_id,plate,event_type,timestamp,device_role,created_at) VALUES(?,?,?,?,?,?)').run(eventId, plate, eventType, timestamp, deviceRole, Date.now());
    return reply.code(201).send({ id: Number(r.lastInsertRowid), eventId, plate, eventType, timestamp, deviceRole });
  });
  app.get('/api/v1/events', async (request, reply) => {
    const raw = request.query?.limit ?? '100';
    const requested = typeof raw === 'string' && /^-?\d+$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isSafeInteger(requested)) return reply.code(400).send({ error: 'invalid_limit' });
    const limit = Math.min(Math.max(requested, 1), 1000);
    return db.prepare('SELECT id,event_id AS eventId,plate,event_type AS eventType,timestamp,device_role AS deviceRole FROM events ORDER BY timestamp DESC LIMIT ?').all(limit);
  });
  app.get('/api/v1/status', async () => state());
  app.get('/api/v1/vehicles/:plate', async (request, reply) => { const plate = normalize(request.params.plate); const result = state().vehicles.find(v => v.plate === plate); if (!result) return reply.code(404).send({ error: 'not_found' }); return { ...result, events: db.prepare('SELECT id,event_id AS eventId,plate,event_type AS eventType,timestamp,device_role AS deviceRole FROM events WHERE plate=? ORDER BY timestamp ASC').all(plate) }; });

  return app;
}

// Importing the application for tests does not open a listener.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const app = buildServer();
  const port = Number(process.env.PORT ?? 8080);
  app.listen({ port, host: process.env.HOST ?? '0.0.0.0' }).catch(e => {
    app.log.error(e);
    process.exit(1);
  });
}
