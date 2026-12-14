# Security review and remediation roadmap

Last reviewed: 2026-12-14
Scope: repository default branch, README and Compose deployment declaration. Source-level API authentication review remains incomplete.

## Open findings

### PARK-SEC-001 — High: API port is published on all host interfaces without a deployment boundary
- **Affected path:** `docker-compose.yml`, service `api`, `ports`.
- **Evidence:** Compose publishes `8080:8080` without a host-IP restriction, TLS proxy, or firewall policy in this Compose file. README documents an HTTP API and shows clients configuring an `http://192.168.1.10:8080` URL.
- **Impact:** the API is reachable on every host interface allowed by the network/firewall. On an untrusted network, vehicle registration data and event synchronization may be exposed to interception or unauthorized requests unless the API implements device authentication and transport protection.
- **Required fix:** decide and document the intended trust boundary. For local reverse-proxy-only deployment, bind to loopback. For direct LAN device access, use HTTPS or a trusted private overlay, per-device credentials or mutual TLS, authorization per device/site, rate limiting, and a narrowly scoped firewall allowing only approved device networks. Never rely on network location alone as identity.
- **Verification:** from an unapproved LAN host, requests are rejected; approved devices authenticate individually; revoked device credentials stop working; event sync remains idempotent; packet capture confirms transport encryption outside a deliberately isolated test network.
- **Status:** Open; no application or deployment changes made in this review.

### PARK-SEC-002 — Medium: Production update trust chain requires a release-signing gate
- **Affected paths:** README update-mechanism and release guidance; Android update client/manifest implementation (not yet inspected in this run).
- **Evidence:** README explicitly states that the current release is a development baseline, no production GitHub Release exists, and unattended updates must not be enabled against unsigned/debug artifacts. The current integrity check is described as SHA-256 validation.
- **Impact:** a checksum fetched from the same mutable update source provides integrity only relative to that source; it does not independently authenticate the publisher if the manifest/source account or release path is compromised.
- **Required fix:** require a protected production signing key, verify APK package signature and expected signer identity before installation, pin trusted release metadata or sign the manifest, and publish only protected tagged release artifacts. Keep unattended updates disabled until tests pass.
- **Verification:** tampered APK, altered manifest, untrusted signer, rollback/downgrade, and unsigned/debug artifact tests all fail closed; valid signed release installs successfully.
- **Status:** Open; this is a documented production gate, not a confirmed exploit in the current code.

## Documentation / acceptance gates
- README already lists device authentication and HTTPS as production requirements; make those release blockers in the PRD and deployment checklist.
- Inspect `server/src`, Android update code, CI workflow permissions, dependency lockfiles, and tests in the next source-review pass.
- Confirm host firewall and actual deployment exposure before describing the service as internet-accessible.

## Review limitations
This review inspected the default branch's root inventory, README and Compose declaration. It did not inspect server routes, Android source, update verifier implementation, dependency advisories, CI workflows, or live infrastructure. Findings are preliminary and not a penetration-test result.


## Source-level findings added — 2026-12-14

### PARK-SEC-003 — High — unauthenticated event and vehicle APIs
- **Status:** OPEN
- **Confidence:** High
- **Evidence:** `server/src/server.js` lines 35–47 defines event ingestion, event listing, status and vehicle-history routes without authentication or authorization middleware. The service listens on `0.0.0.0` at line 49. `docker-compose.yml` publishes the API port without a host-IP restriction (service `api`).
- **Impact / assets:** Any client able to reach the API can submit fabricated vehicle events and read registration-plate/event history. This undermines occupancy state and exposes vehicle movement data.
- **Mapping:** CWE-306, CWE-862; OWASP ASVS 5.0 V4 Access Control and V13 API/Web Service.
- **Remediation:** Implement per-device identity and scoped authorization for event ingestion; separate operator/admin authorization for reads; use TLS or a trusted private overlay; rate-limit and audit; bind behind a controlled boundary; document device enrollment/revocation.
- **Verification:** unauthenticated reads and writes return 401/403; device A cannot impersonate device B or submit disallowed event roles; revoked credentials fail; operator read access is audited; TLS and network boundary tests pass.
- **Residual risk:** Vehicle-event integrity and privacy remain exposed while API is reachable without auth.

### PARK-SEC-004 — Medium — Android sync permits non-TLS endpoints
- **Status:** OPEN
- **Confidence:** High
- **Evidence:** `app/src/main/java/com/binesheb/parking/SyncClient.kt` constructs a URL from the configurable endpoint and posts plate/event data without requiring HTTPS or authenticating the server/device.
- **Impact / assets:** Vehicle plate and movement events may be intercepted or modified when an operator configures an HTTP endpoint or an untrusted network path.
- **Mapping:** CWE-319; OWASP ASVS V9 Communications.
- **Remediation:** Reject non-HTTPS production endpoints; validate trust anchors/hostname; authenticate devices with revocable credentials or mutual TLS; make development-only HTTP explicit and disabled in release builds.
- **Verification:** release build rejects HTTP endpoints; invalid certificates and untrusted hosts fail closed; approved TLS endpoint accepts events; packet capture confirms encrypted transport.

### PARK-SEC-005 — Medium — checksum-only update authenticity
- **Status:** OPEN
- **Confidence:** High
- **Evidence:** `app/src/main/java/com/binesheb/parking/UpdateManager.kt` validates a SHA-256 value obtained from the same remote manifest source and then compares the downloaded APK digest. It does not independently verify a trusted publisher signature/signer identity in this code path.
- **Impact / assets:** Compromise of the manifest/source can replace both APK and checksum. Hash equality alone does not authenticate the publisher.
- **Mapping:** CWE-494; SLSA provenance and artifact-signing practices.
- **Remediation:** Require a signed manifest or independently pinned signing identity; verify APK signer certificate against a protected expected identity; enforce version/anti-rollback policy; keep unattended production update disabled until verified.
- **Verification:** tampered APK, modified manifest, unknown signer and downgrade tests fail closed; trusted signed release passes.

## Review scope update
This pass inspected `server/src/server.js`, Android `SyncClient.kt` and `UpdateManager.kt`, Android CI, PRD/architecture and the existing security roadmap. It did not execute tests, scan dependency advisories, validate the live host firewall, or perform penetration testing.

## Additional project-specific assurance tasks retained from the prior security checklist
- **ANPR accuracy:** validate plate recognition on representative Indian plate formats, lighting, angles, weather and motion; do not use OCR alone for unattended barrier enforcement.
- **Offline durability:** test local queue persistence, duplicate suppression, retry ordering, clock skew and replay after reconnection.
- **Privacy:** define registration-plate data purpose, minimization, access logging, retention and deletion with the data owner.
- **Production update gate:** retain signed release metadata, trusted APK signer verification and anti-rollback as release blockers.


## Additional project-specific assurance tasks retained from the prior security checklist
- **ANPR accuracy:** validate plate recognition on representative Indian plate formats, lighting, angles, weather and motion; do not use OCR alone for unattended barrier enforcement.
- **Offline durability:** test local queue persistence, duplicate suppression, retry ordering, clock skew and replay after reconnection.
- **Privacy:** define registration-plate data purpose, minimization, access logging, retention and deletion with the data owner.
- **Production update gate:** retain signed release metadata, trusted APK signer verification and anti-rollback as release blockers.
