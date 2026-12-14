# Parking Management Security Remediation Roadmap

## P1 — Device and API trust boundaries

- [ ] **Issue #35:** Complete route-by-route source review of Fastify API and dashboard.
- [ ] Require per-device credentials or mTLS for Android event ingestion; scope identity to site, lane and role.
- [ ] Enforce HTTPS for non-loopback production traffic.
- [ ] Add credential rotation/revocation, replay protection, rate limits and strict event validation.
- [ ] Authenticate dashboard users and enforce role-based access separately from device identity.
- [ ] Add audit events, retention/deletion controls and privacy-safe logging.
- [ ] Add negative tests for unauthenticated, revoked, replayed, malformed and cross-site requests.

## P1 — Android distribution and update supply chain

- [ ] Use only production-signed APKs for deployment.
- [ ] Authenticate update metadata (signed manifest/attestation); do not rely on a checksum fetched from the same mutable branch as the artifact.
- [ ] Pin update metadata to immutable release assets and verify signer identity before install.
- [ ] Keep debug builds and unsigned artifacts out of the production update channel.

## P2 — ANPR reliability and privacy

- [ ] Validate plate OCR accuracy under representative Indian plate formats, lighting and motion.
- [ ] Do not use OCR output alone for unattended barrier enforcement.
- [ ] Define data minimization, retention, access logging and deletion for registration-plate data.
- [ ] Test offline queue durability, deduplication and replay after reconnection.

## Evidence and status

- README reviewed: v0.3.0 is a development baseline; no production GitHub Release is published.
- README identifies device authentication as future work and warns against unsigned/debug OTA artifacts.
- API route-level auth is **not yet verified**; issue #35 records the architecture gap without claiming an exploit.
- No application or device was changed by this audit.
