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


## Source re-assessment — 2026-12-16

Scope: fresh default-branch recursive tree (not truncated); reviewed canonical roadmaps, PRD/ANPR, architecture, device protocol, OTA, README, Android manifest/build, Android sync and updater, local SQLite event store, ESP32 firmware, Fastify API and tests, Docker Compose/Dockerfile, Mosquitto example, update script and Android CI. No application, firmware, infrastructure or credential changes were made. No build, test, scanner, device or live-network test was executed.

### PARK-SEC-007 — High — ESP32 setup AP and master control endpoints use no device/operator authentication
- **Status:** OPEN; **confidence:** High.
- **Evidence:** `firmware/src/main.cpp:45-57` starts a setup access point with the fixed password `parking123` (line 48); the SSID suffix is derived from a truncated device MAC value (line 47). The `/configure` POST handler (lines 52-55) accepts role, showroom, device name, Wi-Fi SSID and password and persists them without an authentication check. In master mode, `/api/state` (line 61) and `/api/action` (lines 62-66) are registered without authentication or authorization. The action endpoint changes occupancy/capacity state through caller-supplied action values. No request identity, role authorization, CSRF token or provisioning proof is visible in these handlers.
- **Impact / affected assets:** anyone within Wi-Fi range who knows the shared setup password can join a fresh/unconfigured device's setup AP and alter its configuration, including network credentials and device role. A client able to reach a configured master device can read its state and change occupancy/capacity values. This can corrupt showroom parking availability and undermine device/network trust.
- **Mapping:** CWE-521 (weak password requirements), CWE-306 (missing authentication), CWE-862 (missing authorization), CWE-798 (hard-coded credential); NIST SSDF; applicable ESP32/ESP-IDF and Wi-Fi provisioning hardening guidance. ASVS is not directly applied to embedded firmware; API principles are adapted.
- **Remediation:** remove the shared hard-coded AP password; use a per-device high-entropy provisioning secret or authenticated physical-presence provisioning flow; force credential rotation at first setup; protect configuration endpoints against unauthorized changes; authenticate every master API request and authorize actions by enrolled operator/device role; separate read and write permissions; add rate limits and audit events; define secure factory-reset/reprovisioning and secret-erasure behavior. Do not expose these endpoints beyond a deliberately isolated provisioning network.
- **Verification:** fresh devices do not expose a shared/default credential; unauthenticated configuration and master actions are rejected; device A cannot administer device B; invalid/revoked credentials fail; authorized provisioning works; reset returns to a secure enrollment state; packet capture confirms no Wi-Fi password or credential disclosure; negative tests cover every route.
- **Residual risk:** high until device provisioning and master API identity/access control are implemented and tested. Physical proximity remains a threat to account for in the deployment threat model.

### PARK-GOV-001 — Medium — firmware client role and device protocol are not implemented consistently
- **Status:** OPEN; **confidence:** High for inspected source/document mismatch.
- **Evidence:** `docs/DEVICE-PROTOCOL.md:21-30` describes discovery, registration states and a future mDNS plus UDP/HTTP registration protocol. In `firmware/src/main.cpp:73-86`, a configured device starts the master handlers only when `role == "master"`; no client-mode synchronization or registration handler is present in the inspected firmware file. The documentation describes a protocol as future work, so this is a documented implementation gap, not evidence of a hidden implementation elsewhere.
- **Impact / affected assets:** a device configured as `client` can connect to Wi-Fi but does not establish the documented client registration/synchronization behavior in this firmware entry point. Deployment expectations and multi-device occupancy behavior may therefore be incorrect.
- **Mapping:** NIST SSDF PO/PW traceability and test practices; CWE classification not assigned because this is a functional/requirements traceability gap, not a confirmed security weakness.
- **Remediation:** either implement the documented client registration/event flow with device identity, replay protection and authenticated transport, or explicitly mark client role unsupported and prevent selection until implemented. Trace each protocol requirement to firmware code and tests.
- **Verification:** a client device successfully enrolls, authenticates, reports heartbeats/events and handles reconnect/replay as specified; alternatively, UI/configuration rejects client role with a clear supported-state message until delivery.
- **Residual risk:** medium; multi-device behavior remains unproven.

### Reassessment notes
- Existing `PARK-SEC-003` remains OPEN: Fastify event ingestion and read routes still have no visible authentication/authorization pre-handlers in `server/src/server.js`; caller-supplied event/device roles are vocabulary-checked but not bound to an enrolled identity.
- Existing `PARK-SEC-004` remains OPEN: `SyncClient.kt:18-23` uses a configurable endpoint without an explicit HTTPS/approved-host policy.
- Existing `PARK-SEC-005` remains OPEN: `UpdateManager.kt:18-48` obtains the manifest from mutable `main` and checks a digest from that same source; it does not independently authenticate publisher metadata or pin expected signer identity.
- Existing `PARK-SEC-006` remains OPEN: `server/package-lock.json` was not present in the retrieved recursive tree; CI generates a lockfile during the job before `npm ci`.
- Positive controls: Android CI uses full-SHA-pinned actions and global `contents: read`, with `contents: write` scoped to the release job; the release job verifies the APK signature with `jarsigner -verify -strict`. These do not close the independent update-manifest trust finding.
- Backend tests contain five lightweight assertions and do not exercise route authentication, SQLite persistence or replay/authorization behavior.
- The Compose file publishes API port 8080 without host-IP restriction. Actual firewall, reverse-proxy and internet reachability remain NOT ASSESSED.
- No tests, build, SCA, secret scan, SBOM, firmware compilation, physical-device test, OTA test, backup/restore rehearsal or live network inspection was performed. No finding is VERIFIED.
