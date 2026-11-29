# Repository layout

One root package is sufficient for the current source and tests. No reserved
adapter packages, examples, benchmarks, or website exist.

| Path                                                          | Responsibility                                                                                                     | Ownership boundary                                                                      |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `src/*.res.mjs`                                               | Deterministic generated production ESM.                                                                            | Compiler-owned, tracked, and packaged; never formatted manually.                        |
| `src/IO.res`, `src/IO.resi`                                   | Opaque `IO` description and its interface.                                                                         | Portable library source; no runner, backend, or platform call.                          |
| `src/Fx.res`, `src/Fx.resi`                                   | Opaque `Fx` Reader over `IO` and its interface.                                                                    | Portable library source; no runner, backend, or platform call.                          |
| `tests/IO.test.res`                                           | Deferral, sequencing, and error-mapping cases for `IO`.                                                            | Dev source; generated output stays untracked.                                           |
| `tests/FxSequencing.test.res`                                 | Construction, deferral, sequencing, and error-mapping cases for `Fx`.                                              | Dev source; generated output stays untracked.                                           |
| `tests/FxEnvironment.test.res`                                | Environment access, projection, and live-observation cases for `Fx`.                                               | Dev source; generated output stays untracked.                                           |
| `tests/IoLaws.test.res`                                       | IO laws over generated descriptions (OB-6).                                                                        | Dev source; generated output stays untracked.                                           |
| `tests/FxLaws.test.res`                                       | Fx laws over generated descriptions (OB-7).                                                                        | Dev source; generated output stays untracked.                                           |
| `tests/FxAgreement.test.res`                                  | Fx inertness, model agreement, and classification (OB-1 and OB-9).                                                 | Split from the Fx laws for the authored-size tolerance; never packaged.                 |
| `tests/FxEnvironmentLaws.test.res`                            | Fx environment laws (OB-7 and OB-8).                                                                               | Split from the Fx laws for the authored-size tolerance; never packaged.                 |
| `tests/FastCheck.res`                                         | Test-only binding to fast-check 4.10.2.                                                                            | Documented FFI exception; never packaged.                                               |
| `tests/FxLawModel.res`                                        | Defunctionalized syntax, depth-bounded arbitraries, `build`, and `denote`.                                         | Owned by the law suites; never packaged.                                                |
| `tests/LawHarness.res`                                        | Twice-evaluated observation and typed trace comparison.                                                            | Owned by the law suites; never packaged.                                                |
| `tests/LawSuite.res`                                          | Shared law registration, run count, timeout, and named examples.                                                   | Owned by the law suites; never packaged.                                                |
| `tests/IoEvaluation.res`, `tests/support/io-evaluation.mjs`   | Test-only FFI boundary that evaluates an opaque `IO.t`.                                                            | Replaced by task 1.3.1's runtime entry; never packaged.                                 |
| `tests/consumer.test.mjs`                                     | Plain JavaScript consumer smoke.                                                                                   | Authored test support, never packaged.                                                  |
| `tests/compiler-fixture-matching.test.mjs`                    | Unit tests and negative controls for the matcher and cast scan.                                                    | Authored test support, never packaged.                                                  |
| `tests/compiler-fixtures.test.mjs`                            | Temporary consumer that builds the base and every recorded case.                                                   | Authored test support, never packaged.                                                  |
| `tests/*-contracts.test.mjs`, `tests/generated-gate.test.mjs` | One repository invariant per file, with negative controls.                                                         | Suite-local helpers; no generic workflow framework.                                     |
| `tests/fixtures/compiler/fx-surface/`                         | Seed modules, cases, and metadata; built by the fixture runner and package-check.                                  | Fixture data; never packaged and never built in place.                                  |
| `scripts/check-generated.mjs`                                 | Compare compiler output against the Git index.                                                                     | Root build gate, never a library dependency.                                            |
| `scripts/package-check.mjs`                                   | Inspect a real archive and run isolated JavaScript and ReScript consumers.                                         | Root package-validation gate; always removes its fixture.                               |
| `rescript.json`                                               | Namespacing, sources, exports, warnings, and editor analysis.                                                      | Single ReScript package configuration.                                                  |
| `package.json`, `bun.lock`                                    | Metadata, exact dependencies, ESM entry points, and frozen graph.                                                  | Root package and development tooling.                                                   |
| `bunfig.toml`                                                 | Exclude test bodies from text and LCOV coverage.                                                                   | Current test configuration; no workspace anticipation.                                  |
| `tests/support/package-dependency-contracts.mjs`              | Private package, Dependabot, and coverage assertions.                                                              | Owned by the package and dependency suites; no external reuse.                          |
| `tests/support/toolchain-workflow-contracts.mjs`              | Private Markdown, spelling-gate, and workflow assertions.                                                          | Owned by the Markdown, Makefile, and workflow suites; no external reuse.                |
| `tests/support/compiler-fixture-matching.mjs`                 | Diagnostic matcher, cast scan, one-line control comparison, inventory validation, and build-result classification. | Owned by the two compiler-fixture suites; no external reuse.                            |
| `Makefile`                                                    | Stable contributor entrypoints and sequential commit gates.                                                        | Root build interface.                                                                   |
| `biome.json`                                                  | Authored JavaScript and JSON policy.                                                                               | Excludes compiler output.                                                               |
| `.markdownlint.jsonc`, `.markdownlintignore`                  | Markdown rule policy and excluded paths.                                                                           | Documentation gate.                                                                     |
| `typos.local.toml`, `typos.toml`                              | Narrow spelling overlay and generated shared policy.                                                               | Local exceptions versus shared Oxford authority.                                        |
| `.github/workflows/ci.yml`                                    | Authoritative read-only verification and LCOV artefact.                                                            | Unprivileged PR and main validation.                                                    |
| `.github/workflows/audit.yml`                                 | Weekly and manual advisory auditing.                                                                               | Default-branch dependency surveillance.                                                 |
| `.github/workflows/dependabot-automerge.yml`                  | Dependabot metadata and reusable workflow previews.                                                                | Privileged API operations only; never PR code.                                          |
| `.github/dependabot.yml`                                      | Bounded Bun and action updates.                                                                                    | Minor/patch grouping, separate major review.                                            |
| `docs/contents.md`                                            | Canonical documentation index.                                                                                     | Documentation inventory owner.                                                          |
| `docs/users-guide.md`                                         | Installable surface, import path, and API limits.                                                                  | Consumer-facing truth; states what does not exist.                                      |
| `docs/`                                                       | Consumer and developer guidance, design documents, ADRs, evidence, and plans.                                      | Engineering decisions, not a fabricated product design.                                 |
| `docs/adrs/`                                                  | Bootstrap and product decision records with fixed statuses.                                                        | Indexed by `docs/contents.md`; status vocabulary enforced by `documentation-contracts`. |
| `docs/documentation-style-guide.md`                           | Documentation conventions adopted by this repository.                                                              | Governs authored documentation and decision-record naming.                              |
| `docs/evidence/`                                              | Source and tool evidence behind ADRs, with embedded probe sources.                                                 | Never refex conformance; probes run in scratch directories, not committed as scripts.   |
| `docs/execplans/`                                             | Living execution plans, one per branch.                                                                            | Planning records; ADRs and design documents stay authoritative.                         |
| `AGENTS.md`                                                   | Contributor and agent guidance.                                                                                    | Repository-wide authored-code policy.                                                   |
| `README.md`, `CHANGELOG.md`, `LICENSE`                        | Status, change record, and ISC terms.                                                                              | Package introduction and legal metadata.                                                |
| `.gitignore`                                                  | Compiler internals, test output, coverage, and local state.                                                        | Preserve production generated output.                                                   |

_Table 1: Repository paths and their ownership boundaries._

Search for existing equivalents before introducing helpers. The generated gate
owns only source/output synchronization; the package checker owns only archive
inspection and consumer fixtures; contract-test helpers stay within their
suite. These responsibilities must not become interchangeable command routers.

Two support modules serve the contract suites.
`tests/support/package-dependency-contracts.mjs` belongs exclusively to the
package and dependency suites and asserts package, Dependabot, and coverage
values. `tests/support/toolchain-workflow-contracts.mjs` belongs exclusively to
the Markdown, Makefile, and workflow suites and asserts Markdown,
spelling-gate, and workflow values. `documentation-contracts` and
`generated-gate` use neither. Both receive controlled mutations from their
suites and have no external reuse or build responsibilities. Each suite is a
separate file — package, dependencies, Markdown, workflows, the generated gate,
Makefile ordering and suite registration, and documentation — so a single
invariant stays readable within the authored-file size limit rather than
accumulating in one test file. `documentation-contracts` checks the ADR index
and status vocabulary with a helper private to that suite, as does the
suite-registration check in `makefile-contracts`.

`bunfig.toml` owns the current coverage exclusion for generated test bodies. It
contains no install-linker or workspace configuration and never ships in the
package archive.
