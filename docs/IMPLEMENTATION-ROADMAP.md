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
