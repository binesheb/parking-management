# parking-management — Implementation Roadmap

**Canonical roadmap** · 2026-12-14 · **NOT ASSESSED**

Repository: `binesheb/parking-management`. Record actual product scope, users, platforms, data sensitivity, integrations, constraints and lifecycle from code and project documentation; unknowns remain NOT ASSESSED.

## Industry baseline

Apply relevant controls proportionately:
- [NIST SSDF SP 800-218 v1.1](https://csrc.nist.gov/pubs/sp/800/218/final) — secure SDLC.
- [OWASP ASVS 5.0.0](https://asvs.owasp.org/), [OWASP Top 10](https://owasp.org/www-project-top-ten/) and [Cheat Sheets](https://cheatsheetseries.owasp.org/) — web/API controls and risk-based verification level.
- [CWE](https://cwe.mitre.org/) — weakness taxonomy.
- [SLSA v1.2](https://slsa.dev/spec/v1.2/) and [OpenSSF Scorecard](https://scorecard.dev/) — supply-chain practices.
- Applicable [CIS Benchmarks](https://www.cisecurity.org/cis-benchmarks) and platform/vendor hardening.
- Tailor to mobile, embedded, scanner/device, network, data or docs scope; no certification claim.

## Requirements and design

- [ ] Identify authoritative PRD; record if absent and whether needed.
- [ ] Trace requirements to implementation, tests and acceptance evidence.
- [ ] Reconcile outdated or conflicting docs and designate one authoritative source per topic.
- [ ] Document architecture, data flows, trust boundaries, threat model, interfaces and ADRs.
- [ ] Link related security, release, installation and operations documents.

## Delivery plan

| Phase | Deliverable / exit criteria | Status |
|---|---|---|
| P0 Discovery | Inventory PRD, source, tests, dependencies, CI, deployment and docs | NOT ASSESSED |
| P1 Design | Architecture, threat model, data flows, ADRs, acceptance criteria | NOT ASSESSED |
| P2 Foundation | Reproducible build, configuration/secrets, CI and test harness | NOT ASSESSED |
| P3 Implementation | Requirements delivered with acceptance tests | NOT ASSESSED |
| P4 Assurance | Security, SCA, static, integration, resilience and recovery tests | NOT ASSESSED |
| P5 Release | Version, notes, SBOM, provenance/signing where feasible, deploy/rollback | NOT ASSESSED |
| P6 Operations | Monitoring, backups/restore, support and vulnerability response | NOT ASSESSED |

## Security and privacy

- [ ] Threat model assets, entry points, trust boundaries and abuse cases.
- [ ] Verify identity/authentication, authorization, least privilege and device/site isolation.
- [ ] Validate inputs, file formats, injection defenses, rate limits and abuse controls.
- [ ] Scan secrets; protect credentials in source, logs, images, CI and artifacts.
- [ ] Review transport/storage encryption, key lifecycle, data minimization, retention, deletion and audit.
- [ ] Review dependencies, licenses, provenance, patching, CI permissions, branch protection and pinned workflows.
- [ ] Review container/host/network exposure, service accounts, filesystem permissions and backups.
- [ ] For mobile/device/firmware: device identity, TLS, update signing, anti-rollback and local data protection.
- [ ] Findings require ID, severity, confidence, exact path/line, evidence, impact, standard mapping, remediation, verification and residual risk.

## Quality and release gates

- [ ] Unit, integration, end-to-end and negative/authorization tests.
- [ ] Static analysis, lint/type checks, SCA, license and secret scanning.
- [ ] IaC/container/device/configuration scanning where applicable.
- [ ] SBOM, artifact integrity/provenance and signing where supported.
- [ ] Compatibility, performance, accessibility and resilience tests as relevant.
- [ ] Migration, backup/restore, rollback and DR rehearsal for stateful deployments.
- [ ] CI evidence and no unresolved release-blocking findings before production.

## Operations and documentation

Document installation, prerequisites, ports/network flows, secrets, persistent data, migrations, health checks, monitoring, backups/restore, updates, rollback, support and EOL. Maintain authoritative PRD, architecture/ADR, SECURITY, testing, deployment, operations and troubleshooting docs as applicable. Cross-link, avoid conflicting copies and never store credentials here.

## Task register

Statuses: **NOT ASSESSED, OPEN, PLANNED, IN PROGRESS, BLOCKED, FIXED—UNVERIFIED, VERIFIED, ACCEPTED RISK**. VERIFIED requires implemented fix plus test/evidence, reviewer and date. Accepted risk requires rationale, approver and review date.

| ID | Task | Priority | Status | Evidence |
|---|---|---|---|---|
| ENG-001 | Repository and requirements baseline | High | NOT ASSESSED | Inventory and traceability |
| SEC-001 | Threat model and security assessment | High | NOT ASSESSED | Threat model and mapped tests |
| QA-001 | Automated quality/security gates | High | NOT ASSESSED | Passing CI reports |
| OPS-001 | Deployment, rollback and recovery validation | High | NOT ASSESSED | Rehearsal or justified N/A |

Record every finding with severity, confidence, path/line, evidence, impact, standard mapping, remediation, verification, dependencies, known owner and residual risk.

## Change control

Documentation-only improvements may proceed. Production, credentials, personal data, network exposure, firmware, destructive migrations and persistent storage changes require explicit approval, backup, change plan and rollback. Never claim fixes without implementation and verification. Review every audit cycle and preserve history.

## Review log

| Date | Result |
|---|---|
| 2026-12-14 | Standard roadmap baseline created; project-specific status NOT ASSESSED pending evidence-based review |


## 12. Known security findings

Carry-forward findings from the repository-wide audit; deeper route and Android updater review remains pending.

| ID | Severity | Finding | Required verification | Status |
|---|---|---|---|---|
| PARK-SEC-001 | High | Compose publishes API port 8080 on all host interfaces; README describes HTTP device synchronization. | Inspect every route; device authentication/authorization, TLS, revocation, network restriction and rate-limit tests. | OPEN |
| PARK-SEC-002 | Medium | Update flow uses SHA-256 integrity checks, but a digest alone does not authenticate the release publisher. | Verify APK signer identity and signed release metadata; reject unsigned/untrusted artifacts and test tamper cases. | OPEN |

Do not infer that every API route is exploitable from port exposure alone. Keep production deployment blocked until the actual endpoint controls and update trust chain are verified.


## Security tracking

The canonical security findings and source-review evidence are maintained in [SECURITY-ROADMAP.md](SECURITY-ROADMAP.md). Do not create a second independent security register.


## Evidence refresh — 2026-12-15

### Scope inspected
Current default-branch evidence: README, `docs/PRD-ANPR.md`, `docs/ARCHITECTURE-ANPR.md`, `docs/OTA.md`, `docs/DEVELOPMENT.md`, `docs/DEVICE-PROTOCOL.md`, `docs/HARDWARE.md`, `docs/LOCAL-ANDROID-SERVER.md`, both canonical roadmaps, `server/src/server.js`, `server/package.json`, `server/test/server.test.js`, Android `SyncClient.kt` and `UpdateManager.kt`, `app/build.gradle.kts`, `app/src/main/AndroidManifest.xml`, `docker-compose.yml`, and `.github/workflows/android-ci.yml`.

### Requirements/implementation reconciliation
- PRD production gates include device identity, authenticated TLS API, retention and audit logging. Current API routes have no visible authentication/authorization; see PARK-SEC-003.
- Android sync does not explicitly enforce HTTPS; see PARK-SEC-004. Platform cleartext defaults are not an adequate substitute for an explicit release policy.
- Update client validates a digest from a manifest fetched from mutable `main` but does not independently authenticate publisher metadata or pin the expected APK signer; see PARK-SEC-005.
- Backend tests contain five basic assertions and do not exercise routes, authentication, SQLite persistence, replay, rate limiting or retention.
- CI uses SHA-pinned actions and read-only default permissions; the tag-only release job uses write permission and protected signing secrets. No explicit SCA, secret scanning, SBOM or provenance attestation was evidenced in the inspected workflow.
- `server/package-lock.json` was not found at the checked path; CI generates a lockfile before `npm ci`. See PARK-SEC-006.
- Compose publishes API port 8080 on all host interfaces and persists SQLite in a named volume. Live firewall/proxy/TLS and backup configuration were not inspected.

### Priority order
1. **P0 / PARK-SEC-003:** device identity, lane-scoped write authorization and operator read authorization.
2. **P0 / PARK-SEC-005:** independent update publisher authentication and anti-rollback.
3. **P1 / PARK-SEC-004:** HTTPS-only production sync and host trust policy.
4. **P1 / PARK-SEC-006:** committed backend lockfile, SCA, license and SBOM evidence.
5. **P1 / OPS-001:** host firewall/proxy boundary and SQLite backup/restore rehearsal.
6. **P2 / QA-001:** route integration, offline queue, duplicate/replay, clock-skew and device authorization tests.

Owners are unassigned. No finding is VERIFIED. No code or infrastructure change was made; no tests or scanners were run.


## Evidence refresh — 2026-12-16

### Scope and project-specific state
Fresh default-branch recursive tree retrieved without truncation. Inspected PRD/ANPR, architecture, device protocol, OTA, README, Android manifest/build, Android sync and updater, SQLite event store, ESP32 firmware, Fastify API/tests, Docker/Compose, Mosquitto example, update script, CI and both canonical roadmaps.

Project scope evidenced by repository: Android CameraX/ML Kit ANPR lane clients with local SQLite outbox, Fastify/SQLite event API, ESP32 master/setup firmware, MQTT example communication artifacts, and signed Android release workflow. Production deployment and hardware/site configuration remain unverified.

### Findings and task traceability
- **PARK-SEC-003 / P0:** API device identity and role-scoped authorization. Server routes remain unauthenticated in inspected source.
- **PARK-SEC-007 / P0:** replace shared ESP32 setup password; authenticate provisioning/configuration and master state/action endpoints; establish secure physical reset and enrollment.
- **PARK-SEC-005 / P0:** independent Android/firmware publisher authentication, anti-rollback and trusted release metadata.
- **PARK-SEC-004 / P1:** enforce HTTPS and approved endpoint policy in production Android builds.
- **PARK-SEC-006 / P1:** commit backend lockfile; add SCA/license/SBOM evidence.
- **PARK-GOV-001 / P1:** reconcile client-role/device-protocol documentation with implemented firmware; either implement authenticated client registration/sync or disable unsupported role.
- **OPS-001 / P1:** inspect actual host firewall/proxy, restrict API network exposure and rehearse SQLite backup/restore.
- **QA-001 / P2:** add API integration/authorization, device provisioning, firmware route, offline queue, replay, clock-skew, OTA tamper/rollback and recovery tests.

### Release gates
Production remains blocked until API and device endpoints enforce authenticated identity and least privilege; Android production sync enforces trusted TLS; update publisher identity and anti-rollback are verified; vehicle-plate data retention/access controls are approved; and backup/restore plus negative authorization tests pass. ANPR must not independently actuate barriers until representative Indian plate accuracy and fail-safe human/physical controls are validated.

### Delivery/operations ownership
Owners remain UNASSIGNED; no dates or delivery commitments inferred. Dependencies: device enrollment and key lifecycle precede device authorization; API identity precedes production sync; signing trust precedes unattended updates; persistent data policy precedes production retention and backup gates.

### Review log
| Date | Result |
|---|---|
| 2026-12-16 | Full tree refreshed; firmware setup/master API authentication gap and firmware client-role traceability gap recorded; existing API, TLS, update and lockfile findings remain open. No code or infrastructure changes; no tests/scans/device validation executed. |


## Governance addendum — phased milestones and observability

This section supplements this repository's canonical roadmap; it does not create a second plan or assert that controls are already implemented.

### Phased implementation milestones

| Phase | Deliverable | Owner | Status | Dependencies | Acceptance evidence |
|---|---|---|---|---|---|
| 1. Baseline | Confirm scope, lifecycle, requirements/PRD traceability, architecture and ADRs | Project owner: NOT ASSIGNED | NOT ASSESSED | Repository/product context | Reviewed requirements-to-component traceability and recorded ADRs |
| 2. Engineering | Implement prioritized milestones with unit, integration and regression tests | NOT ASSIGNED | NOT ASSESSED | Phase 1 | Reproducible build and passing automated tests |
| 3. Assurance | Complete risk-appropriate security, dependency, secret, license and supply-chain checks | NOT ASSIGNED | NOT ASSESSED | Phase 2 | Findings recorded with evidence; no unapproved critical/high release blockers |
| 4. Release | Validate deployment, rollback, operational documentation and recovery | NOT ASSIGNED | NOT ASSESSED | Phase 3 | Staged deployment evidence and successful rollback/recovery exercise where applicable |

### Operations, observability and incident response

Define project-appropriate health signals, structured logs, metrics, diagnostics, alert thresholds, audit events, retention limits and escalation/runbook links. Embedded projects should include device health, provisioning/update outcomes and recovery telemetry; infrastructure projects should include service reachability, configuration drift and backup health; applications should include request/error/latency and authorization-denial signals. Do not log credentials, tokens, employee/customer payloads or unnecessary personal data. Required instrumentation and operational tests: **NOT ASSESSED** until verified in source, deployment configuration and runtime evidence.

### Release-gate evidence

Record build and test commands/results, SAST/SCA/secret/license scan outputs, applicable IaC/container checks, SBOM and provenance verification where feasible, CI least-privilege review, deployment/rollback evidence, and backup-restore evidence for stateful components. Map web/API controls to versioned OWASP ASVS 5.0.0 requirements at a risk-appropriate level; use SSDF SP 800-218 v1.1, CWE classifications, SLSA and OpenSSF Scorecard practices, and applicable CIS/vendor guidance for other project types. Status remains **NOT ASSESSED** until evidence, reviewer and review date are recorded.


## Deployment lifecycle review — 2026-12-25

DEPLOY-UPDATE-001: updater now rejects all nonignored local changes, validates canonical Git origin, rolls back source safely on failed firmware build, reports build recovery separately (no hardware flash). Shell syntax passed; PlatformIO install/build and hardware not verified.

Status: FIXED—UNVERIFIED for runtime/code items until the acceptance tests pass; documentation changes and static checks only verified. Reviewer: automated maintenance. No production execution or destructive operations.

Verification evidence, 2026-12-25, code revision `1748f855cfcb44d8de69b82cc8907d0452653b11`: Exact-code [CI #100](https://github.com/binesheb/parking-management/actions/runs/51782576433) PASS. Bash syntax verified; CI is the existing Android/firmware project workflow, not execution of every updater branch. Source rollback and on-device testing remain pending; no release or firmware deployment initiated.

## ANPR sync contract repair — 2026-12-28

PARK-ANPR-SYNC-001: Android `MainActivity.kt` stores `DeviceRole.code` and `SyncClient.kt` posts it in the event envelope. The server instead allowed only event-type strings for deviceRole, causing valid Android traffic to return 400 and stop the retry queue. Align validation with Domain.kt's four role/event mappings, preserve matching legacy event-name role values, reject mismatches, and isolate server construction for in-memory Fastify route tests without starting a listener. No change to client event storage, occupancy policy, release workflow, authentication or device enrollment. This does not close PARK-SEC-003: a caller-supplied role is not an authenticated identity. CI route tests and target Android device sync remain the acceptance gates.


### PARK-ANPR-SYNC-002 — conflicting duplicate event IDs must not be acknowledged (2026-12-31)

Existing PRD-ANPR offline durable sync, event-history integrity, input validation and replay requirements; owner 18:09 IST routine-safe PRD direction. Exact base `ec1c98f9a772c268b2895a8ad52697ce6b81a1ee`. Server previously returned 200 duplicate for any already-stored eventId, even if plate, event type or timestamp differed. Android marks all 2xx events synced, so a conflicting payload could disappear from its retry queue. Accept only exact canonical event retry (normalized plate/type/timestamp, semantically matching existing legacy/current role); return 409 event_id_conflict for conflicting payload without exposing plate or mutating original. Tests use synthetic events, verify compatible role aliases, exact retries, each mismatch and unchanged event count/occupancy. Existing queue retains non-2xx, no automated conflict overwrite, no new credentials/authorization, deployment, firmware or production APK/tag. Production constraints remain open; full CI required.

Verification: exact code `ce29d6423c9f0153de56e7e9effbc4b760f4a5a0`, [CI 52977350039](https://github.com/binesheb/parking-management/actions/runs/52977350039) completed successfully: server 9/9 Node tests including same-event retry/conflicting-ID route regression and Docker build; Android unit tests and APK builds passed. Release job skipped on main (no production tag). PARK-ANPR-SYNC-002 VERIFIED source/CI, no live vehicle data, physical device, production deployment, firmware or signed release. Local conflict-review workflow and previously documented authentication/TLS/privacy gates remain outstanding.

### PARK-ANPR-API-001A — validate event list query limits (2 Jan 2027)

Existing PRD-ANPR input-validation and event log requirements; owner standing routine maintenance approval. Base `6da36a5a0905212ec4c8d9754dd7ff539c6c29ff`. Malformed, repeated, fractional or unsafe-integer limit values were passed through to SQLite or coerced to unintended queries. Accept a single decimal integer (default 100), preserve existing clamp to 1–1000 and newest-first order, return explicit 400 invalid_limit for malformed limits before querying. Add synthetic in-memory Fastify/SQLite route regression for seven invalid cases and five valid/default/boundary queries; no live traffic, real plate data, authentication, data collection or release changes. This does not close PARK-SEC-003 or PARK-SEC-004; production identity/TLS/privacy gates remain open. Status: IMPLEMENTED—VERIFICATION PENDING.

Verification (2 Jan 2027): exact source `22c1e3c3bb47e22962f78a5894d94bc729a002a5`, [CI 53275176314](https://github.com/binesheb/parking-management/actions/runs/53275176314), all ten Node tests passed (including 12 new query cases in actual in-memory Fastify/SQLite route test), Docker build, Android tests and unsigned APK builds passed. Release skipped on main; no real plates, live access, production or release. VERIFIED source/CI; auth, TLS, physical and privacy gates remain open.
