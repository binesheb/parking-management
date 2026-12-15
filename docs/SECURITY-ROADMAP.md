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


## Source re-assessment — 2026-12-15

Scope: current default-branch source retrieved for `server/src/server.js`, `app/src/main/java/com/binesheb/parking/SyncClient.kt`, `app/src/main/java/com/binesheb/parking/UpdateManager.kt`, `.github/workflows/android-ci.yml`, `app/build.gradle.kts`, `app/src/main/AndroidManifest.xml`, `docker-compose.yml`, `server/package.json`, and `server/test/server.test.js`. PRD, architecture, OTA and development documents were also retrieved. No code was changed and no tests or scans were executed.

### PARK-SEC-003 — High — unauthenticated event and vehicle APIs (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `server/src/server.js`, route declarations for `POST /api/v1/events`, `GET /api/v1/events`, `GET /api/v1/status`, and `GET /api/v1/vehicles/:plate`; none attaches an authentication or authorization pre-handler. The event handler accepts caller-supplied `deviceRole` and `eventType` from the request body and validates only that each belongs to the allowed vocabulary; it does not bind the two values to an authenticated device identity. The server listens on `0.0.0.0`; `docker-compose.yml` publishes `8080:8080`.
- **Impact / assets:** reachable clients can fabricate vehicle movement events and read registration-plate/event history; they can claim any permitted lane role. This threatens occupancy correctness and exposes movement data.
- **Mapping:** CWE-306, CWE-862, CWE-345; OWASP ASVS 5.0 V4 Access Control, V13 API and Web Service.
- **Remediation:** establish device enrollment and revocable device credentials; authenticate every write; authorize event type and lane role against server-side device registration; separately authorize operator reads; require TLS or a private authenticated overlay; rate-limit, audit and define retention.
- **Verification:** unauthenticated reads/writes fail; device A cannot claim device B or a disallowed lane; revoked credentials fail; operator access is scoped and audited; replay/duplicate tests remain idempotent.
- **Residual risk:** high until API identity and access control are implemented and tested.

### PARK-SEC-004 — Medium — sync client does not enforce HTTPS (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `app/src/main/java/com/binesheb/parking/SyncClient.kt`, `post(endpoint, event)` constructs a URL from the stored endpoint and opens an `HttpURLConnection` without checking scheme/host or configuring an explicit trusted transport policy. README's Android setup example uses an `http://` LAN URL. The manifest does not explicitly enable cleartext traffic; Android platform policy may block cleartext by default for this target, but that is not a substitute for an application-level production endpoint policy.
- **Impact / assets:** if cleartext is permitted by device/network configuration, plate and movement events can be observed or modified in transit; endpoint misconfiguration may route sensitive events to an untrusted host.
- **Mapping:** CWE-319; OWASP ASVS V9 Communications.
- **Remediation:** require HTTPS in production builds and validate endpoint host policy; use a managed private CA or mutual TLS where appropriate; make any local development exception explicit, debug-only and impossible in release.
- **Verification:** release build rejects HTTP and unexpected hosts; invalid certificates fail closed; approved TLS sync succeeds; packet capture shows no cleartext plate/event data.
- **Residual risk:** medium until release-build enforcement and transport tests exist.

### PARK-SEC-005 — Medium — update integrity is not independent publisher authentication (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `app/src/main/java/com/binesheb/parking/UpdateManager.kt` retrieves the manifest from mutable `main`, then downloads a release APK and compares SHA-256 against the manifest value. The client does not independently verify a signed manifest or pin/compare the expected APK signer certificate. HTTPS and hash equality protect transport/integrity relative to the fetched manifest, but do not independently authenticate the publisher if the manifest source is compromised. The Android package installer applies platform package-signature rules; this code does not make the expected signer identity an explicit pre-install gate.
- **Impact / assets:** compromise of the update source could replace both manifest and APK digest; a release trust-chain compromise could target deployed devices.
- **Mapping:** CWE-494, CWE-345; SLSA provenance and artifact-authentication practices; Android app-signing guidance.
- **Remediation:** sign release metadata with a separately protected key or pin the expected signing certificate/public-key identity in the app; verify before installer launch; enforce monotonic version/anti-rollback; protect release branch/tag policy; keep unattended production updates disabled until verified.
- **Verification:** tampered APK, modified manifest, unknown signer, invalid signature and downgrade fail closed; trusted signed release succeeds; trust-key rotation has a documented recovery process.
- **Residual risk:** high for unattended updates until independent publisher authentication is implemented.

### CI and test evidence refresh
- `.github/workflows/android-ci.yml` uses SHA-pinned actions and global `contents: read`; the tag-only release job elevates to `contents: write`, signs the release APK using GitHub secrets, verifies the APK signature with `jarsigner -verify -strict`, computes SHA-256 and publishes an update manifest to `main`. The workflow checks that the release tag commit is an ancestor of `origin/main`. These are positive controls, but the workflow does not show an explicit SBOM, SLSA provenance attestation, dependency/SCA scan, secret scan, license report or independent manifest signature.
- `server/package.json` declares Fastify 5.10.0 and `node --test`; `server/test/server.test.js` contains five lightweight unit assertions, not route-level authorization or persistence integration tests.
- `server/package-lock.json` was not found at the checked path. The workflow runs `npm install --package-lock-only` before `npm ci`, so dependency resolution is not demonstrably locked to a committed lockfile at the inspected path.
- No test, build, SCA, secret scan, SBOM generation, APK signing run, deployment or live network test was executed in this review.

### Additional release-gate task
- **PARK-SEC-006 — Medium — backend dependency lockfile and supply-chain evidence missing at inspected path**
  - **Status:** OPEN; **confidence:** High for missing checked path, not a claim of vulnerable dependencies.
  - **Evidence:** `server/package.json` exists; retrieval of `server/package-lock.json` returned NOT_FOUND. CI creates/updates a lockfile during workflow execution before `npm ci`.
  - **Impact:** dependency resolution may vary over time and the reviewed source tree does not provide a committed lockfile for reproducible backend installs.
  - **Mapping:** NIST SSDF PW.4/PW.6; SLSA build dependency/provenance practices.
  - **Remediation:** generate and commit a reviewed lockfile, use `npm ci` without mutating dependency metadata, add SCA/license reporting and retain an SBOM.
  - **Verification:** clean checkout installs deterministically with `npm ci`; lockfile is current; SCA/license reports are archived; no unexpected dependency drift.
  - **Residual risk:** dependency integrity/reproducibility remains unverified.



## Source re-assessment — 2026-12-15

Reviewed current default-branch files: `server/src/server.js`, `SyncClient.kt`, `UpdateManager.kt`, `.github/workflows/android-ci.yml`, `app/build.gradle.kts`, `AndroidManifest.xml`, `docker-compose.yml`, `server/package.json`, and `server/test/server.test.js`, plus README, PRD, architecture, OTA and development documentation. No code was changed; no tests or scans were run.

### PARK-SEC-003 — High — unauthenticated API (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `server/src/server.js`: `POST /api/v1/events`, `GET /api/v1/events`, `GET /api/v1/status`, and `GET /api/v1/vehicles/:plate` have no visible authentication or authorization pre-handler. The write handler accepts caller-supplied `deviceRole` and `eventType`, checking only that each belongs to an allowed vocabulary; it does not bind either to an authenticated device. The server listens on `0.0.0.0`; `docker-compose.yml` publishes `8080:8080`.
- **Impact:** reachable clients can fabricate vehicle events and read plate/event history, claiming any permitted lane role.
- **Mapping:** CWE-306, CWE-862, CWE-345; OWASP ASVS 5.0 V4 and V13.
- **Remediation:** enroll devices with revocable identities; authenticate writes; authorize lane role against server-side registration; separately authorize operator reads; require TLS/private authenticated overlay; rate-limit, audit and define retention.
- **Verification:** anonymous reads/writes fail; device A cannot claim device B; revoked credentials fail; operator reads are scoped/audited; replay tests remain idempotent.
- **Residual risk:** high until identity and access control are implemented and tested.

### PARK-SEC-004 — Medium — production sync transport not explicitly constrained to HTTPS (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `app/src/main/java/com/binesheb/parking/SyncClient.kt` builds a URL from the stored endpoint and opens `HttpURLConnection` without application-level scheme/host validation. README gives an `http://` LAN example. The manifest does not explicitly enable cleartext; Android platform defaults may block it, but that is not an explicit production policy.
- **Impact:** if cleartext is permitted by device configuration, plate and movement events can be observed or modified in transit.
- **Mapping:** CWE-319; OWASP ASVS V9.
- **Remediation:** enforce HTTPS and approved hosts in release builds; use managed trust anchors or mutual TLS; allow local HTTP only in explicit debug builds.
- **Verification:** release rejects HTTP/unapproved hosts; invalid certificates fail closed; approved TLS sync succeeds; packet capture shows no cleartext events.
- **Residual risk:** medium until release enforcement and transport tests exist.

### PARK-SEC-005 — Medium — update hash does not independently authenticate publisher (reconfirmed)
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `UpdateManager.kt` fetches a manifest from mutable `main`, downloads a release APK and compares its SHA-256 with the manifest. The client does not independently verify a signed manifest or pin the expected APK signer identity. Android package-installer signature rules still apply, but this code has no explicit expected-signer pre-install gate.
- **Impact:** compromise of the manifest source could replace both the APK and its digest.
- **Mapping:** CWE-494, CWE-345; SLSA artifact-authentication practices; Android app-signing guidance.
- **Remediation:** sign release metadata with a separately protected key or pin expected signing identity; verify before installer launch; enforce monotonic version/anti-rollback; protect release tags.
- **Verification:** altered manifest/APK, unknown signer, invalid signature and downgrade fail closed; trusted release succeeds.
- **Residual risk:** high for unattended updates until publisher authentication is independent.

### PARK-SEC-006 — Medium — backend dependency lockfile absent at checked path
- **Status:** OPEN; **confidence:** High for the checked path only.
- **Evidence:** `server/package.json` declares Fastify 5.10.0 and `node --test`; retrieval of `server/package-lock.json` returned NOT_FOUND. CI runs `npm install --package-lock-only` before `npm ci`, generating dependency metadata during the workflow.
- **Impact:** backend dependency resolution is not demonstrably pinned by a committed lockfile; reproducibility and dependency review are weakened. This is not evidence of a known vulnerable dependency.
- **Mapping:** NIST SSDF PW.4/PW.6; SLSA dependency/provenance practices.
- **Remediation:** commit a reviewed lockfile; use `npm ci` without mutating dependency metadata; add SCA, license reporting and SBOM.
- **Verification:** clean checkout installs deterministically; lockfile is current; SCA/license reports and SBOM are retained.
- **Residual risk:** dependency integrity/reproducibility remains unverified.

### CI and test evidence
`.github/workflows/android-ci.yml` uses SHA-pinned actions and global `contents: read`; the tag-only release job elevates to `contents: write`, signs the production APK using GitHub secrets, runs `jarsigner -verify -strict`, computes SHA-256 and publishes a manifest to `main`. It verifies that the tag commit is an ancestor of `origin/main`. Positive controls noted; no explicit SCA, secret scan, license report, SBOM or provenance attestation appears in this workflow. `server/test/server.test.js` contains five lightweight assertions, not route/auth/SQLite integration tests. No build, test, scan, signing run, deployment or live network test was executed.
