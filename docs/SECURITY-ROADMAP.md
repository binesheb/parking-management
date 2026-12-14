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
