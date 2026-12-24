# Validate error composition with ordinary and polymorphic variants (1.2.3)

This ExecPlan is a living document. Keep `Constraints`,
`Tolerances (exception triggers)`, `Risks`, `Progress`,
`Surprises & discoveries`, `Decision log`, `Outcomes & retrospective`,
`Conformance basis`, `Verification plan`, and `Artefacts and notes` current as
work proceeds. Once marked `COMPLETE`, it is a historical record and later
changes require a new plan rather than retroactive edits.

Status: DRAFT (six-expert review applied; awaiting owner approval)

Branch: `1-2-3-validate-error-composition-variants`

Base: `efa8322598ff80e5f8c54110629d0b24ef2999ce` (`origin/main` when inspected)

Roadmap item: `1.2.3` in `docs/roadmap.md`

## Purpose / big picture

Roadmap 1.2.3 asks whether errors from separately compiled services compose at
real ReScript interfaces without casts and without pretending that recovery can
forget failures that remain possible. Architecture decision record (ADR) 006
already selects ordinary closed variants with explicit `mapError` injection as
the default, while permitting open polymorphic variants for independent modules
that deliberately contribute to one open set. This task supplies executable
evidence against the actual package rather than repeating only the old toy
probes.

After delivery, consumers can compile ordinary service errors into an
application error through explicit injection, or compose intentionally open
polymorphic variants through separate `.resi` files. `IO.result` is the single
new primitive. `Fx.result`, `Fx.catchError`, and `Fx.match` retain exactly the
input error type `E` in their residual error channel; the latter two are
derived from `Fx.result` and existing combinators. Compiler fixtures reject
wrong injection, closed disjoint polymorphic variants, and free-output recovery
signatures.

A fixture-local `DirectContract.result` checks the proposed native-await type
relationship through compile-time calls. A fixture-local `Never` checks the
abstract infallible-channel encoding and named unsafe escapes. Neither fixture
module enters the package or executes. Production `Direct` and public `Never`
remain later decisions.

The roadmap success sentence must be amended with owner approval to make its
evidence boundary precise: this task validates residual-`E` typing and
standalone recovery, while tasks 1.3.1 and 1.3.5 validate runtime mixed-cause
preservation. The current `IO.t` is only `unit => result<'a, 'e>` and cannot
represent defects, interruption, release failures, or compound causes. No proof
or runtime claim is silently inferred from a type signature.

## Scope exclusions and owner authority

Out of scope are production `Cause`, `Direct`, a runner, an Effect or other
backend adapter, release-issue payload design, lifecycle and cancellation
behaviour, promise settlement, React, network/process adapters, public `Never`,
`fromResult`, `fromOption`, `mapResult`, `mapOption`, `extend`, traversal
helpers, toolchain upgrades, and repository dependency changes.

The owner alone must approve this plan, ADR 010, the amended roadmap success
criterion, and any fallback if the bounded generic-proof feasibility experiment
fails. If the owner instead requires runtime mixed-cause evidence in 1.2.3,
this plan is blocked and must be replaced by a larger cause-first plan with
revised architecture, proof obligations, and budgets. Merge, publication, and
release require separate explicit authorization and are not part of this plan.

The implementer runs the repository gates. A contributor with the official
ReScript editor extension must also run `Start Code Analyzer` after production
changes and record the result; continuous integration (CI) must not be
described as running that editor-only analysis.

## Constraints

- Implementation starts only after explicit owner approval of this plan and the
  proposed ADR 010 decisions under `Interfaces and dependencies`.
- Preserve ReScript 12.3.1, Bun 1.4.2, `rescript-bun` 2.1.0, fast-check 4.10.2,
  and all existing package manifests and lockfiles. Proof-feasibility tools are
  scratch-only and never become repository dependencies in this task.
- Keep `src/` portable and free of Bun, Node, browser, React, Effect, unsafe
  casts, primitives, and foreign bindings. The only authorized production
  exports are the exact `IO`/`Fx` signatures listed below.
- Public modules remain exactly `IO` and `Fx`. `Never` and `DirectContract` live
  only in the compiler fixture base. Do not amend ADR 008 or change archive
  membership.
- Preserve `IO.t<+'a, 'e>` and `Fx.t<+'a, 'e, -'r>` opacity and invariant `'e`.
  Add no raw `run`, general fold, representation exposure, backend type, or
  annotation-level cast. `IO.result` is the scoped observation primitive;
  `Fx.catchError` and `Fx.match` must be derived rather than adding `IO`
  equivalents.
- Extend `tests/fixtures/compiler/fx-surface/` and its existing runner. Case
  files are `.res` only and compile as `src/Case.res`; cross-interface services
  belong in `base/*.res` plus `base/*.resi`. Add no second runner or evaluator.
- The two executable ReScript test-only foreign boundaries remain exactly
  `tests/IoEvaluation.res` and `tests/FastCheck.res`. Unsafe `Never` forgeries
  are non-executed compiler fixtures, not new executable test boundaries.
- Keep authored files below 400 lines. Split suite-owned escape scanning and its
  tests before the existing matching and inventory files approach that limit.
- Rebuild and stage production `.res.mjs` with its source. Never hand-edit or
  independently format compiler output; keep generated test JavaScript
  untracked.
- Do not modify completed ExecPlans or the historical sections of
  `docs/evidence/type-level-probes.md`. Record new observations in this plan or
  a clearly scoped new evidence section.
- Leave both roadmap 1.2.3 checkboxes unchanged during planning. During
  implementation, check them only after the owner-approved amended success
  statement and all its evidence are complete.
- The planning diff contains only this ExecPlan.

## Tolerances (exception triggers)

Use the literal base `efa8322598ff80e5f8c54110629d0b24ef2999ce`, not a moving
`origin/main`. Count every changed non-ExecPlan file, including generated
files, towards the file limit. Exclude compiler-generated `src/*.res.mjs` from
line counts. Fixture sources and metadata are code; `Makefile` and executable
scripts are code; prose is documentation. Configuration has a zero-line budget
because no declarative settings change is needed.

```bash
BASE=efa8322598ff80e5f8c54110629d0b24ef2999ce
git diff --name-only "$BASE"...HEAD -- . \
  ':(exclude)docs/execplans/1-2-3-validate-error-composition-variants.md'
git diff --numstat "$BASE"...HEAD -- src tests scripts Makefile \
  ':(exclude)src/*.res.mjs'
git diff --numstat "$BASE"...HEAD -- package.json rescript.json bun.lock
git diff --numstat "$BASE"...HEAD -- README.md CHANGELOG.md AGENTS.md docs \
  ':(exclude)docs/execplans/1-2-3-validate-error-composition-variants.md'
```

For each `--numstat` row, net lines are the first number minus the second. Sum
those values within each category; categories cannot offset one another.

- Files: stop above 55 changed non-ExecPlan files.
- Code: stop above 2,200 net lines, excluding generated production JavaScript.
- Configuration: stop on any net change to `package.json`, `rescript.json`, or
  `bun.lock`.
- Documentation: stop above 800 net lines outside ExecPlans.
- Interface: stop for any production export beyond `IO.result`, `Fx.result`,
  `Fx.catchError`, and `Fx.match`, or any new public module.
- Architecture: stop if implementation needs production `Cause`, `Direct`,
  public `Never`, a runner, a release payload, a backend adapter, or a
  permanent proof harness.
- Dependencies: stop for any repository dependency or separate checked-in
  verification package. Scratch pins authorized for EP-M0 are not shipped.
- Evidence: stop for a cast in a positive case, an unintended negative
  diagnostic, a vacuous Direct alias, or a free-output diagnostic that is only
  weak generalization.
- Iterations: stop after three unsuccessful attempts for one fixture diagnostic
  or one gate failure cause.
- File size: stop if a coherent split cannot keep an authored file below 400
  lines; plan the escape-helper split rather than exceeding the limit.
- Fixture cost: EP-M0 records the baseline case count, compiler invocation
  count, and wall clock. Stop for an owner-reviewed scope or budget change if
  the projected matrix exceeds the existing 120-second advisory budget. Keep
  each compiler process bounded at 60 seconds and never run competing compiler
  jobs to improve elapsed time.
- Elapsed work: no time limit applies; healthy tool queues are not failures.

The expected distinct footprint is 43 to 50 files: M0 about three documentation
files plus scratch artefacts; M1 about twelve code files; M2 about twenty code
and documentation files; M3 about twenty code and documentation files; M4 about
nine documentation files. Expected totals are roughly 1,500 net code lines and
500 net documentation lines. These estimates include fixture controls, harness
properties, and the planned file splits.

The completed 1.2.2 plan exceeded its original 30-file/800-line limit,
finishing at 33 files and 1,164 net lines after review required fail-closed
tests and file splits. Task 1.2.1 also needed an owner-approved revision. This
plan budgets the known recovery and escape controls up front; historical
overruns do not permit exceeding the approved limits.

## Risks

- Risk: type witnesses are mistaken for production mixed-cause semantics.
  Severity: high. Likelihood: medium. Mitigation: owner-approved roadmap
  wording, real standalone recovery tests, and explicit 1.3.1/1.3.5 gates.
- Risk: free-output fixtures reject only because of weak generalization.
  Severity: high. Likelihood: medium. Mitigation: EP-M0 proves module-type
  ascription and concrete type fragments before the production exports land.
- Risk: Direct evidence is a self-ascribed stub. Severity: high. Likelihood:
  medium. Mitigation: use a polymorphic runner field and compile-time calls,
  then ablate the signature/body and require the negatives to become accepted.
- Risk: unsafe `Never` fixtures bypass the scanner or executable boundary.
  Severity: high. Likelihood: medium. Mitigation: array-based exact exemptions,
  generated-domain harness properties, no fixture execution, and an exact
  nine-entry exemption inventory across eight exempt cases.
- Risk: added cases make the serial suite exceed its time budget. Severity:
  medium. Likelihood: high. Mitigation: measure the baseline, focus red/green
  runs with `-t`, and run the full matrix once per milestone through `make all`.
- Risk: helper growth exceeds 400 lines. Severity: medium. Likelihood: high.
  Mitigation: move escape scanning/policy and its tests into coherent
  suite-owned modules before adding cases.
- Risk: open variants hide misspellings or accidental sharing. Severity: medium.
  Likelihood: medium. Mitigation: retain ordinary variants as the default and
  document the diagnostic/refactoring trade-off.
- Risk: current documentation suggests newer language or verifier behaviour.
  Severity: medium. Likelihood: low. Mitigation: rolling manuals inform design
  only; pinned compiler and verifier probes decide feasibility.

## Progress

- [x] (2026-12-09 01:15Z) Confirmed the clean base, adopted the existing task
  branch, loaded the required skills, and found no existing ExecPlan.
- [x] (2026-12-09 01:15Z) Indexed required documentation with CodeGraph and
  recorded its missing ReScript source graph.
- [x] (2026-12-09 01:15Z) Completed two read-only Wyvern reviews and Firecrawl
  research into ordinary and polymorphic variants.
- [x] (2026-12-09 01:46Z) Completed Pandalump, Wafflecat, Buzzy Bee, Telefono,
  Doggylump, and Dinolump review and synthesized the required revisions.
- [x] (2026-12-09 01:46Z) Recorded the initial planning gate failure: dependency
  installation succeeded; `make all` stopped at `mdtablefix --check`.
- [x] (2026-12-09 02:12Z) Revised ExecPlan passed `make all` with pinned Bun
  1.4.2: 264 tests, zero failures, and all serial gates passed.
- [ ] Owner explicitly approves the plan, ADR 010, and roadmap evidence wording.
- [ ] `EP-M0` Baseline, ADR 010, and bounded feasibility probes complete.
- [ ] `EP-M1` Ordinary and polymorphic-variant composition evidence complete.
- [ ] `EP-M2` Conservative recovery and Direct type evidence complete.
- [ ] `EP-M3` Fixture-local `Never` and trusted-base evidence complete.
- [ ] `EP-M4` Documentation, roadmap reconciliation, and delivery complete.

No implementation milestone is discharged by this planning document.

## Surprises & discoveries

- Observation: CodeGraph has no ReScript graph for this worktree. Evidence:
  reindex reported three files, all skipped; module summary returned only TOML.
  Impact: structural claims use CodeGraph's Markdown index and named-file
  inspection; no grep-based substitute or imaginary call graph is claimed.
- Observation: task 1.2.1 already contains ordinary-variant injection and an
  error-variance pair. Evidence: `base/Workflow.res` and current `cases.json`.
  Impact: 1.2.3 adds missing wrong-injection and open-variant evidence without
  renaming or repeating completed fixtures.
- Observation: `Fx.map(fx, value => Ok(value))` inhabits the conservative result
  type but never converts a failure into `Error(e)`. Evidence: current source
  and ADR 006 cause lemma LC-4. Impact: it is rejected as recovery
  implementation evidence.
- Observation: only `IO.result` is needed from the primitive layer. Evidence:
  `Fx.catchError` can sequence `Fx.result` with `Fx.flatMap`, and `Fx.match`
  can map that result; a future mixed cause remains in the residual channel and
  short-circuits before either handler. Impact: no redundant `IO.catchError` or
  `IO.match` exports are introduced.
- Observation: the current one-exemption schema cannot represent an
  `external ... = "%identity"` declaration, which produces two findings.
  Evidence: the scanner patterns and ADR 006 n4 probe. Impact: migrate to an
  exact array of exemptions with complete-findings validation rather than
  hiding one finding.
- Observation: the matching and inventory suites are already near 400 lines.
  Evidence: named-file review by the expert panel. Impact: escape policy gets a
  planned suite-owned helper and test suite rather than destabilizing existing
  files.
- Observation: ADR 006 assigns recovery, `Never`, cause implementation, and
  generic-proof feasibility to 1.2.3 while design §7 and runtime tasks assign
  behaviour later. Impact: ADR 010 enumerates each assignment and its evidence
  status; no lemma is marked proved here.
- Observation: the current ReScript manuals describe nominal ordinary variants,
  structural polymorphic variants, and the latter's weaker diagnostics and
  refactoring support. Evidence: Firecrawl retrieval of
  <https://rescript-lang.org/docs/manual/variant/> and
  <https://rescript-lang.org/docs/manual/polymorphic-variant/> on 2026-12-09.
  Impact: rolling v12/latest prose guides rationale only; pinned fixtures
  supply compiler evidence. An additional LemmaScript specification scrape was
  oversized, was not read, and supplies no evidence.

## Decision log

- D1. Decision: adopt the existing task branch at `efa8322`. Rationale: the
  requested rename collided with an existing branch at the same commit;
  adopting it preserves unrelated history. Date/Author: 2026-12-09, planning.
- D2. Decision: ordinary closed variants plus explicit injection remain the
  default; open polymorphic variants require an intentional open contribution
  set. Rationale: ADR 006 and the manual's nominal-versus-structural trade-off.
  Date/Author: 2026-12-09, proposed for owner approval.
- D3. Decision: add only `IO.result`; implement `Fx.result` through it and
  derive `Fx.catchError`/`Fx.match` through existing `Fx` combinators.
  Rationale: this minimizes the primitive surface, satisfies completed 1.2.1
  decision D-5, and gives the required future mixed-cause short-circuit path. A
  fixture-only `Fx.map(Ok)` is not recovery. Date/Author: 2026-12-09, proposed
  for approval.
- D4. Decision: use fixture-local `DirectContract.result` with a concrete
  polymorphic runner field and compile-time calls. Rationale: roadmap 1.2.3
  names Direct recovery types, while design §12 D3 and tasks 1.4.1/1.4.2 retain
  implementation and lifecycle behaviour. No stub or runtime invocation is
  delivered. Date/Author: 2026-12-09, proposed for approval.
- D5. Decision: make `Never` fixture-local and leave public `Never` to 1.3.1.
  Rationale: a real fixture `.res`/`.resi` pair proves the same abstraction and
  can parameterize real `Fx.t`, without changing ADR 008 or package contents.
  Date/Author: 2026-12-09, proposed for approval.
- D6. Decision: retain a scratch generic-`'e` verifier feasibility experiment in
  1.2.3, but move production `Cause` and the LC-1 to LC-3 implementation proof
  to 1.3.1. Rationale: ADR 006 requires early tool evidence, while a separately
  proved toy is not proof of refex. LC-4 compound propagation and LC-5 remain
  1.3.1/1.3.5 obligations. Date/Author: 2026-12-09, proposed for approval.
- D7. Decision: use finite compiler fixtures and named Bun behaviours for the
  language/API claims, plus fast-check properties for new pure escape-scanner
  and exemption-validation functions. Rationale: generated-domain harness logic
  benefits from properties, as 1.2.2 review established; success versus
  standalone failure does not need a new generator. Date/Author: 2026-12-09.
- D8. Decision: add no new user-facing fenced examples until the shared
  tested-example loader required by the documentation style guide exists.
  Rationale: completed 1.2.2 decision D9 records that prerequisite; use prose,
  inline signatures, and existing compiled examples instead. Date/Author:
  2026-12-09, planning.
- D9. Decision: replace the single fixture exemption with an exact array-based
  escape policy and split its ownership into a suite-owned helper and suite.
  Rationale: the `%identity` foreign declaration has two legitimate findings;
  every declared and undeclared finding must still be accounted for.
  Date/Author: 2026-12-09, proposed for approval.
- D10. Decision: amend roadmap 1.2.3's success to residual-`E` type evidence and
  standalone behaviour now, with runtime mixed-cause preservation explicitly
  assigned to 1.3.1/1.3.5. Rationale: the current tree cannot construct a
  compound cause; checking the original box would overstate evidence. If the
  owner rejects this wording, leave both boxes unchecked and stop for a
  cause-first plan. Date/Author: 2026-12-09, proposed for approval.
- D11. Decision: use focused suites during Red/Green and one `make all` per
  milestone commit. Rationale: `make all` already runs `check-fmt`, `lint`, and
  `test` sequentially; duplicating those targets doubles the serial compiler
  matrix without adding evidence. Run coverage after `make all`, because
  `package-check` cleans the coverage directory. Date/Author: 2026-12-09.

## Outcomes & retrospective

Planning has not changed runtime or package behaviour. The intended outcome is
an executable record separating variant composition, conservative recovery
signatures, current standalone behaviour, fixture-only abstraction evidence,
and open complete-cause/runtime obligations.

Before completion, reconcile ADR 010, ADR 006's amendments, `docs/design.md`,
`docs/context.md`, `docs/roadmap.md`, the guides, and this plan. The completed
1.2.1 and 1.2.2 plans remain historical. No baseline, toy proof, or
compile-only Direct fixture may be described as production mixed-cause
verification. EP-M4 must replace this planning summary with actual outcomes,
commands, revisions, limitations, and lessons.

## Context and orientation

`src/IO.res` represents `IO.t<'a, 'e>` as `unit => result<'a, 'e>`;
`src/Fx.res` is a Reader over that `IO`. Their `.resi` files keep the
representations opaque. There is no production runner, backend adapter, `Cause`,
`Direct`, or `Never`. `tests/IoEvaluation.res` and
`tests/support/io-evaluation.mjs` form the sole evaluator and reject unexpected
representations.

`tests/compiler-fixtures.test.mjs` copies the package `files` allowlist into an
isolated consumer, copies every base module, and builds each case as
`src/Case.res`. This is package-allowlist evidence, not by itself a
packed-archive test. `scripts/package-check.mjs` independently packs the
archive and compiles and runs clean JavaScript and ReScript consumers.

`tests/support/compiler-fixture-matching.mjs` currently owns diagnostic
matching, escape scanning, one-line controls, inventory validation, and
fail-closed build classification. Its existing callers are the runner and
matching/inventory suites. EP-M3 moves escape scanning and exemption policy to
`tests/support/compiler-fixture-escapes.mjs`, with
`tests/compiler-fixture-escapes.test.mjs` owning its examples and properties.
`Makefile` explicitly selects that new suite in `test`; compiler fixtures
remain outside generated-code coverage. `tests/ErrorComposition.test.res` owns
recovery behaviour and enters both `test` and `coverage`.

`tests/interface-contracts.test.mjs` owns exact production signatures.
`tests/support/package-dependency-contracts.mjs`,
`tests/package-contracts.test.mjs`, and `scripts/package-check.mjs` continue to
assert two public modules and the existing archive; adding fixture-only modules
must not change those lists. `tests/makefile-contracts.test.mjs` enforces suite
registration. `scripts/check-generated.mjs` compares production output against
the Git index, so stage intended source/interfaces/output consistently before
`make all`.

Read these documents at the base revision:

- `docs/contents.md` for authority and existing plan links.
- `docs/terms-of-reference.md` §§6-9, especially G2, G4, G6, Q4, and Q5.
- `docs/design.md` §§3.3, 4.1-4.3, 7, 10.1-10.2, 11, and 12, distinguishing
  design D3/D8 from this plan's D3/D8.
- `docs/context.md` §§1-4, the §7 source register, and §8's Lody learning
  crosswalk. Lody observations motivate refex contracts but are not refex
  results.
- ADR 002, ADR 003, ADR 004, ADR 005, ADR 006, and ADR 008 under `docs/adrs/`.
- `docs/evidence/type-level-probes.md` for R9a/R9b, f2-f4, n1-n5, and their toy
  limitations; `docs/evidence/verification-feasibility.md` for FX-1 pins,
  trusted base, one-level/string-only cause results, and known tool limits.
- `docs/users-guide.md`, `docs/developers-guide.md`,
  `docs/repository-layout.md`, and `docs/documentation-style-guide.md`.
- Completed `docs/execplans/1-2-1-smallest-opaque-fx-surface.md` and
  `docs/execplans/1-2-2-positive-and-negative-compiler-fixtures.md` for
  deferrals, harness lessons, and budget history. Do not edit either.

Use `rescript-router`, `rescript-types-and-modules`,
`rescript-errors-and-results`, `rescript-bun-testing`, and
`rescript-build-and-config`. Use `rescript-property-testing` for the new
harness properties. Use `rescript-deductive-verification` for the bounded EP-M0
probe and the later production proof; neither the skill nor a toy result is
proof of refex.

## Conformance basis

All upstream artefacts are inspected at `efa8322`. Governing requirements are
terms-of-reference G2 (inspectable outcomes), G4 (usable composition), and G6
(evidence status). Design E1 assigns error composition to 1.2.1-1.2.3; E3/E9
and E5 retain runtime and Direct behaviour. ADR 006 is a candidate contract;
ADR 008's accepted two-module package remains unchanged.

Traced requirements and gaps:

- `REQ-INJECTION`: ordinary service errors enter a workflow's domain sum only
  through type-correct explicit `mapError` injection.
- `REQ-OPEN`: separately exported open polymorphic variants compose; closed
  disjoint variants reject at composition.
- `REQ-RECOVERY`: consumer `result`, `catchError`, and `match` retain exactly
  input `E` in their residual channel and recover only standalone failures.
- `REQ-DIRECT-TYPE`: `DirectContract.result` scope and `Fx` input share `E` and
  `R`; native promise rejection has no typed channel.
- `REQ-NEVER`: the fixture's abstract `Never.t` rejects ordinary construction
  and keeps named unsafe escapes visible in the trusted base.
- `GAP-NEGATIVE-INJECTION`: variance evidence exists, wrong injection does not.
- `GAP-REAL-OPEN`: R9a/R9b are toy probes, not actual package consumers.
- `GAP-RECOVERY`: no production recovery operation or real free-output fixture
  exists.
- `GAP-NEVER`: no committed real `.res`/`.resi` fixture covers the n-probes.
- `GAP-CAUSE`: production mixed causes, cause lemmas LC-1 to LC-5, and Direct
  runtime behaviour remain open and are not closed by this task.

```plaintext
TOR-G2 -> design-4.1/4.2 -> ADR-006 -> REQ-INJECTION -> EP-M1 -> EV-COMPILER
TOR-G2 -> design-4.1 -> ADR-006 -> REQ-OPEN -> EP-M1 -> EV-COMPILER
TOR-G2/G4 -> ADR-006 recovery -> REQ-RECOVERY -> EP-M2 -> EV-RECOVERY
TOR-G2 -> design-7/ADR-006 -> REQ-DIRECT-TYPE -> EP-M2 -> EV-DIRECT-TYPE
TOR-G2 -> ADR-006 infallibility -> REQ-NEVER -> EP-M3 -> EV-NEVER
TOR-G2/G6 -> design-10.1/E1 -> EP-M4 -> EV-PACKAGE + EV-GATES
GAP-CAUSE -> ADR-010 + owner-approved roadmap wording -> 1.3.1/1.3.5 and 1.4.x
```

At each milestone, check assigned requirements, ADR 010, trusted boundaries,
exports, dependencies, and trace links. A falsified candidate contract or new
runtime representation sets this plan to `BLOCKED`; record the affected links,
options, and required owner acceptance before continuing.

## Verification plan

### Abstract model

Let `A` be success, `E` expected error, and `R` environment. Under the existing
test premises, callbacks terminate, do not throw, and have no effects beyond a
test-owned trace. The current standalone equations are:

```plaintext
IO.result(succeed(a)) = succeed(Ok(a))
IO.result(fail(e))    = succeed(Error(e))
Fx.result(fail(e))    = succeed(Error(e))
Fx.catchError(fx, h)  = Fx.flatMap(Fx.result(fx), outcome =>
                          switch outcome { Ok(a) -> succeed(a) | Error(e) -> h(e) })
Fx.match(fx, onError, onSuccess) =
  Fx.map(Fx.result(fx), outcome =>
    switch outcome { Ok(a) -> onSuccess(a) | Error(e) -> onError(e) })
```

Construction and `Fx.provide` run no user callback. Each combinator runs its
callback at most once per evaluation of that combinator's result. A failing
`catchError` handler propagates its error and is not re-caught. The current
representation cannot construct a mixed cause, so compound propagation is not
claimed by these equations.

For variants, open `[> #Timeout]` and `[> #Malformed(string)]` rows must unify
across separate interfaces; closed `[#Timeout]` and `[#Malformed(string)]` must
not. Ordinary `ClockError.t` and `LogError.t` do not unify implicitly. Recovery
module types relate residual `E` to input `E`; an independently quantified `F`
must not satisfy the real module signature.

### Invariants and lemmas

- `INV-INJECTION`: ordinary service errors remain distinct unless explicitly
  injected; wrong payloads and implicit widening reject.
- `INV-OPEN`: open rows compose across `.resi`; closed disjoint rows reject.
- `INV-RECOVERY-TYPE`: each consumer recovery combinator's residual error is
  exactly input `E`, never independent `F`.
- `INV-STANDALONE`: current `IO`/`Fx` recovery satisfies the equations above,
  with deferral, exact callback counts, and fresh repeated evaluation.
- `INV-DIRECT-SCOPE`: `DirectContract.result` links scope/input `E` and `R` at
  compile-time call sites; no promise rejection or lifecycle claim follows.
- `INV-NEVER`: fixture consumers cannot construct `Never.t` through its
  interface; `unit` is not accepted; unsafe primitives are named exceptions.
- `L-RECOVERY-PRESERVATION` (ADR 006 LC-4): standalone `Expected(e)` becomes
  `Error(e)`, while compound causes propagate unchanged. This task covers the
  current standalone arm and residual type only; 1.3.1/1.3.5 retain the
  compound arm.
- `L-FREE-OUTPUT-ERASURE` (LC-6): old f3/f4 probes support a future cause-model
  parametricity argument. New module-ascription fixtures establish only that
  the actual exported signature is not free-output polymorphic. Over the
  current raw `result`, converting every failure to `Ok(Error(e))` would not
  erase a cause, so no LC-6 implementation theorem is claimed.
- LC-1 to LC-3 remain selected for substantive machine-checked proof against
  production compiled JavaScript at 1.3.1. EP-M0's generic toy probe is tool
  feasibility evidence only. LC-5 remains a later throwing-mapper conformance
  obligation.

### Axioms (trusted, not verified here)

- `AXIOM-COMPILER`: ReScript 12.3.1 type checking, `.resi` abstraction,
  diagnostics, and generated JavaScript implement the language forms used.
- `AXIOM-RUNTIME`: Bun 1.4.2 and `@rescript/runtime` 12.3.1 execute the emitted
  JavaScript as observed; tests do not cover arbitrary stacks or scheduling.
- `AXIOM-EVALUATOR`: the existing IO evaluator accepts only the current
  thunk/result representation and fails loudly otherwise.
- `AXIOM-UNSAFE`: `Obj.magic`, `%identity`, polymorphic foreign declarations,
  `%raw`, untyped JavaScript, `Option.getUnsafe`, `Null.getUnsafe`, and
  `Array.getUnsafe` can forge `Never.t`; they are outside the abstraction
  guarantee. Only the six ADR-assigned fixture forgeries are committed.
- `AXIOM-DIRECT-CONTRACT`: the runner-field scope is a 1.4.1 hypothesis, not a
  working native-await bridge.
- `AXIOM-EXTERNAL-DOCS`: rolling manuals explain trade-offs but do not establish
  pinned compiler or verifier behaviour.
- `AXIOM-PROOF-PROBE`: the EP-M0 scratch tool chain shares FX-1's trusted
  bridge, LemmaScript, Dafny, Z3, contract attachment, and correspondence
  limits. Its toy proof establishes tool support for the tested generic shape
  only.

### Verification matrix

| Claim and premises                                                | Interface boundary                                                 | Evidence required now                                                                                              | Evidence later                                                                     | Acceptance, non-vacuity, and limits                                                                                                                                                 |
| ----------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INV-INJECTION`; distinct ordinary errors, invariant `Fx.'e`      | Package-allowlist `Fx.resi` and service `.resi` files              | Wrong-injection reject plus injected accept; existing variance pair                                                | 1.3.1/1.3.5 mixed mapError                                                         | Concrete payload types appear in the intended diagnostic; accept compiles cast-free. No mapper-semantics claim.                                                                     |
| `INV-OPEN`; separately exported rows                              | `Remote`/`Parse` base interfaces and real `Fx.flatMap`             | Open accept and closed reject/control                                                                              | Only if a later public API adopts open rows                                        | Open compiles; closed reports the pinned incompatible/no-common-constructors diagnostic. A one-line selector supplies the control.                                                  |
| `INV-RECOVERY-TYPE` for `Fx.result`, `catchError`, `match`        | Actual `Fx.resi` module matching                                   | Conservative/free-output pair per operation; exact `IO.result`/`Fx` interface contracts                            | 1.3.1 adapter reruns                                                               | Only the outer residual parameter changes; concrete `E`/`F` fragments appear. Weak generalization, syntax, or missing-module failure is invalid.                                    |
| `INV-STANDALONE`; terminating deterministic nonthrowing callbacks | Generated `IO`/`Fx` via the existing evaluator                     | Success/failure, handler-failure, deferral, count, and repeat tests; targeted ablations                            | 1.3.1/1.3.5 compound cases                                                         | Each equation has a witness; map-only result, ignored handler, and unhandled match mutants fail. Current representation only.                                                       |
| `INV-DIRECT-SCOPE`; no typed rejection channel                    | Fixture `DirectContract.res/.resi`, real `Fx.t`                    | Compile-time matching call, free-output rejection, scope/error mismatch; signature/body ablation                   | 1.4.1 implementation; 1.4.2 lifecycle                                              | Calls type-check but never execute. Ablating the relation makes negatives unexpectedly compile and fails the runner.                                                                |
| `INV-NEVER`; abstraction plus unsafe trusted base                 | Fixture `Never.res/.resi` and case sources                         | `unit`/construction/`let rec` rejects with controls, local n1/n3 accepts, six forgery accepts, infallible `Fx` use | 1.3.1 public-module decision and foreign-rejection classification                  | Every reject has a one-line accept; exact nine-entry exemption inventory across eight exempt cases and scanner properties pass. Fixtures never execute.                             |
| LC-4 compound arm; LC-5                                           | Future production cause and adapter                                | Standalone arm and residual-`E` evidence only; live docs retain the open gate                                      | 1.3.1 and 1.3.5, including ablations                                               | No compound-cause or throwing-mapper pass is claimed now.                                                                                                                           |
| LC-1 to LC-3; future generic production `Cause<'e>`               | EP-M0 scratch generic toy; later production compiled JavaScript    | Bounded generic translation/proof feasibility, correspondence and one non-vacuous mutant                           | 1.3.1 deep-shape proof, full correspondence, mutation catalogue, translation check | EP-M0 accept requires all named toy obligations, zero proof holes, and intended mutant failure. It is not refex proof. Unsupported/crashed output blocks for explicit ADR fallback. |
| Harness integrity and registration                                | Existing runner, new escape helper/suite, Makefile, packed archive | Exact diagnostic controls, scanner/exemption examples and properties, suite inventory, package-check               | CI on implementation changes                                                       | Missing files/modules, wrong diagnostics, abnormal exits, ninth exemptions, and undeclared escapes fail closed. Compiler fixtures are not runtime coverage.                         |

_Table 1: Contracts, evidence timing, and unresolved gates._

### Methods and non-vacuity

Use module-type ascription for free-output recovery negatives. The shape for
`result` is:

```rescript
module type FreeResult = {
  let result: Refex.Fx.t<'a, 'e, 'r> => Refex.Fx.t<result<'a, 'e>, 'f, 'r>
}
module Check: FreeResult = Refex.Fx
```

The accept changes only outer `'f` to `'e`; nested `result<'a, 'e>` is
unchanged. Apply the same pattern to `catchError` and `match`, preserving every
input and handler type. EP-M0 compiles these exact shapes against scratch
candidate modules and records post-format locations/fragments. A diagnostic
containing only `type variables that cannot be generalized` is a wrong-reason
failure. Each negative must name the concrete supplied and expected types or
the independent `'f`.

The exact `IO.resi` contract covers its single new primitive; no redundant
free-output `IO` pair is required because ADR 006's recovery family is the
consumer-facing `Fx` family plus `Direct.result`. The behavioural suite still
exercises `IO.result` directly and every `Fx` derivation.

Every negative names an accept control differing on exactly one formatted line.
Use a one-line open/closed module selector where that keeps the pair
structural. No unrelated warning, second error, syntax error, or missing
dependency can satisfy a rejection. Existing wrong-reason and abnormal-build
controls remain in force.

The Direct accept type-checks a call whose scope is supplied as a function
parameter. Rejects change only scope `E` (or `R`) or the returned
expected-value type. No generated Direct fixture JavaScript is run. Temporarily
replace the implementation with a universally returning panic and loosen the
signature to independent variables; the mismatch negatives must unexpectedly
compile, causing the fixture suite to fail. Restore and rerun.

`Never` controls are explicit:

- `never-unit` rejects `let value: Never.t = ()`; its one-line control exports
  `let eliminate = (value: Never.t) => Never.absurd(value)` instead.
- `never-abstract-record` rejects record construction through `Never.t`; its
  control uses the elimination function on a supplied value.
- `never-polymorphic-rec` rejects a `let rec` construction of the local
  `{absurd: 'a. 'a}` encoding; its control constructs the record through a
  function argument rather than recursion.
- n1 recursive-record and recursive-variant encodings, and n3's internal
  divergent construction, are accept-only language controls, not forced into
  fake one-line pairs. n5 is the accept-only elimination witness.
- Six accept-only forgery cases cover `%identity` with its foreign declaration,
  another polymorphic foreign declaration, `%raw`, `Option.getUnsafe`,
  `Null.getUnsafe`, and `Array.getUnsafe`. None is executed.

Replace `castScanExemption` with `escapeExemptions`, an array of exact
`kind`/line/reason entries, migrating the two existing variance witnesses.
Every finding must match exactly one exemption and every exemption must match
one finding; duplicates and extras reject. The exact inventory is eight exempt
cases carrying nine finding exemptions: two variance findings plus seven
forgery findings across six cases, because `%identity` also has a foreign-
declaration finding. A synthetic ninth exempt case, carrying a tenth finding,
must fail. Avoid scanner keywords in fixture comments because the scanner is
syntactic.

The new escape suite includes named controls and fast-check properties over
generated source lines and exemption arrays. Use 100 runs with a recorded fixed
seed and replay path; generate each supported token in valid source contexts,
and generate missing, duplicate, and unexpected exemption relationships.
Preserve minimal counterexamples as named regressions. These properties test
repository harness logic, not compiler variant semantics.

No snapshot, asynchronous, lifecycle, React, network, or process suite is
applicable. No new production property generator is needed for the finite
success/standalone-failure partitions. Existing law/property suites provide
regression evidence.

### Formal verification decision

The compiler directly checks row typing, opacity, and signatures; named tests
cover straightforward standalone control flow. No model checking or production
machine-checked proof is appropriate without a production `Cause`.

ADR 006 nevertheless requires generic-payload tool evidence before the later
proof gate depends on it. EP-M0 therefore runs a bounded scratch-only
`GenericCause` feasibility experiment using the pinned FX-1 route. It uses a
`@genType`, `@tag` cause with record payloads and generic input/output error
types, a small shape/payload contract set, correspondence audit, and a
non-expected-leaf mutant. Deep recursive shape and the actual higher-order
production mapper remain 1.3.1 obligations.

Accept only if the bridge, correspondence audit, and LemmaScript/Dafny run
report each named toy obligation with zero errors and the mutant fails the
intended contract. A crash, missing artefact, absent contract, or unsupported
generic translation is not a pass. Allow at most four prover invocations:
initial run, one mutation, and at most two diagnosed revisions. On unsupported
generic semantics, set this plan `BLOCKED` and obtain owner approval for an
explicit ADR 006 fallback; do not silently substitute property tests or a
detached production claim.

### Suggested behaviour-driven scenarios

The repository has Bun `describe`/`test`, not a behaviour-driven development
(BDD) feature runner. This proposed `tests/features/error-composition.feature`
is documentation only; do not create it or add a runner. The verification
matrix owns detailed acceptance, and the existing Given/When/Then test titles
implement these scenarios.

```gherkin
Feature: Compose expected errors across module interfaces
  Scenario: Inject and recover typed failures
    Given separate services with distinct ordinary errors
    When a consumer injects them and recovers a standalone failure
    Then the application error remains typed and the residual error stays E

  Scenario: Compose intentional open variants
    Given remote and parse operations behind separate interfaces
    When their open errors are sequenced
    Then composition succeeds and the closed disjoint control is rejected

  Scenario: Check the Direct type without a Direct runtime
    Given a scope and computation sharing E and R
    When DirectContract.result is type-checked at a call site
    Then matching calls compile and mismatches reject without execution

  Scenario: Keep the infallible fixture abstract
    Given the fixture-local Never interface
    When ordinary construction and named unsafe forgeries are compiled
    Then ordinary construction rejects and each trusted escape is explicit
```

## Plan of work

Proceed milestone by milestone and never commit a failing red state. Use
focused suites for Red/Green and ablations. One sequential `make all` per
milestone satisfies the required `check-fmt`, `lint`, and `test` gates and the
pre-commit gate. Delegate it to `scrutineer`; read its cited log after failure
rather than starting a competing run. Keep functional and refactoring commits
separate.

### `EP-M0` Baseline, ADR 010, and bounded feasibility probes

1. Confirm the literal base, clean tree, and owner approval of D2-D6 and D9-D10.
   Through `scrutineer`, run unchanged `make all` and the compiler fixture
   suite; record revision, test/case/invocation counts, wall clock, and logs.
   Project the expanded matrix cost before adding cases.
2. Add `docs/adrs/adr-0010-error-composition-and-recovery.md` in the
   repository's Y-statement format, with `accepted` status only when plan
   approval expressly accepted its contents. Index it in `docs/contents.md`. Do
   not amend ADR 008.
3. In ADR 006's `## Amendments`, preserve and quote the original assignments,
   then record: production cause implementation and LC-1 to LC-3 proof move
   from “tasks 1.2.3 and 1.3.1” to 1.3.1; 1.2.3 exercises only current
   standalone LC-4 plus residual typing; the generic-`'e` experiment remains
   1.2.3 as a scratch feasibility check; one free-output module-signature
   fixture per consumer recovery combinator lands now; and n-probes use
   fixture-local `Never`. ADR 010 must also state explicitly that public
   `Never` moves from completed 1.2.1 decision D-5's 1.2.3 assignment to 1.3.1.
   Cite ADR 010 and this plan. ADR 006 is a candidate, so no accepted-ADR
   status banner applies; follow the repository's `## Amendments` convention.
4. In fresh scratch directories under `/tmp`, compile the exact candidate
   `IO`/`Fx` interfaces, including `match`, the module-ascription pairs, Direct
   runner-field calls, open/closed controls, and ordinary injection pair. Prove
   each ordinary reject/control pair with `differsByOneLine`. Capture actual
   diagnostics after formatting and remove scratch sources afterwards.
5. Run the generic-proof feasibility experiment described below. Record pins,
   supported syntax, per-obligation outcomes, trusted base, reproducibility,
   mutation result, and maintenance limits in this plan's
   `Artefacts and notes`; do not rewrite the historical probe record.
6. Accept only cast-free positives and intended type mismatches. Stop if Direct
   needs a vacuous alias, if `match` requires a rename not accepted by ADR 010,
   or if the generic route needs an unapproved fallback.

End state: exact fixture sources and diagnostics are reproducible, ADR 010 owns
the evidence boundary, and the fixture cost is measured. Recovery: remove
scratch directories and revert the documentation commit. No production gap is
discharged.

### `EP-M1` Validate ordinary and open variant composition

1. Red: add `cases/fx-error-open-compose.res`,
   `cases/fx-error-open-closed.res`, and their `cases.json` entries, consuming
   base `Remote`/`Parse` modules that do not yet exist. Run only the open
   accept with `-t` and record its missing-module infrastructure failure. No
   base file imports a missing module at this stage.
2. Green: add `base/Remote.res/.resi` with open/closed `#Timeout` producers and
   `base/Parse.res/.resi` with open/closed `#Malformed(string)` operations.
   Export functions so rows generalize across `.resi` boundaries.
3. Confirm the closed case reports
   `These polymorphic variants are incompatible - they share no common constructors.`
   at the formatted call site. Keep the open/closed pair one line apart
   through a module selector if necessary.
4. Add `cases/fx-error-closed-inject.res` with both real injections in the case,
   not a call to existing `Workflow.diagnosed`. Add
   `fx-error-closed-wrong-injection.res`, changing exactly one constructor or
   payload so `ClockError.t` versus `LogError.t` is the intended mismatch.
   Reuse existing error/service modules and variance fixtures.
5. Log focused runs, ablate one explicit injection and one open row, restore,
   and rerun. Run one full `make all`, record the complete matrix wall clock,
   and commit the coherent fixture/evidence change.

End state: `GAP-NEGATIVE-INJECTION` and `GAP-REAL-OPEN` close with
`EV-COMPILER`. Recovery: revert this fixture-only commit.
Recovery/Direct/`Never` remain open.

### `EP-M2` Add conservative recovery and validate the Direct type

1. Red: add `tests/ErrorComposition.test.res` against the intended public
   functions before implementation. Cover both `IO.result` branches; all `Fx`
   success/error branches; ordinary and polymorphic payloads; handler failure;
   no construction/provision callback; exact callback counts; and repeated
   evaluation. Register the suite in `test` and `coverage`. Run the focused
   suite with `tee` and record the missing-value diagnostic.
2. Green: add only `IO.result` to `IO.resi`/`IO.res` and the three listed
   operations to `Fx.resi`/`Fx.res`. Implement `IO.result` by exhaustive
   switch; suspend `Fx.result`'s environment application; derive
   `Fx.catchError` with `Fx.flatMap(Fx.result(...))` and `Fx.match` with
   `Fx.map(Fx.result(...))`. Rebuild and stage `IO`/`Fx` source, interfaces,
   and generated output.
3. Update `tests/interface-contracts.test.mjs`, `tests/consumer.test.mjs`, and
   `scripts/package-check.mjs` to exercise the real exports. The archive and
   package-contract module lists remain unchanged.
4. Add the three proven `Fx` conservative/free-output module-ascription pairs to
   `cases.json` and `cases/`. Require concrete type fragments and reject weak
   generalization as a wrong reason.
5. Add fixture base `DirectContract.res/.resi` using the concrete runner record
   under `Interfaces and dependencies`. Add a matching-call accept, free-output
   reject, and scope/error mismatch reject with one-line controls. Type-check
   calls but never execute the fixture; no fixture enters the archive. Ablate
   the signature/body relation and require the negatives to become accepted.
6. Run focused logs, ablations, one `make all`, then `make coverage`. Read the
   coverage report and require every new `IO`/`Fx` function and switch arm to
   be exercised; record named tests and report paths rather than relying on a
   green exit or inventing a threshold.

End state: `GAP-RECOVERY` closes for current standalone behaviour and residual
typing with `EV-RECOVERY` and `EV-DIRECT-TYPE`. Compound LC-4, LC-5, and Direct
runtime remain open. Recovery: revert the atomic commit; M1 still compiles.

### `EP-M3` Commit fixture-local `Never` and harden escape accounting

1. Red: add only case consumers and metadata that reference a not-yet-existing
   base `Never`; no existing base module imports it. Record the accept case's
   missing-module classification. Add the new escape suite expectations before
   implementing the helper split.
2. Green: add `base/Never.res/.resi` with private `{absurd: 'a. 'a}`, abstract
   `type t`, and `absurd = (_: t) => JsError.panic("Never.absurd reached")`.
   The argument is ignored. Do not add `src/Never`, package exports, generated
   production output, or a JavaScript loudness test.
3. Commit the n1/n3 accept-only language controls, the n2-shaped recursive-field
   reject/control, n5 elimination accept, `unit` and abstract-construction
   reject/control pairs, infallible real-`Fx` composition, and six independent
   non-executed forgery accepts specified above.
4. Move escape scanning/policy into
   `tests/support/compiler-fixture-escapes.mjs`; add
   `tests/compiler-fixture-escapes.test.mjs` to `make test`. Migrate all
   metadata to `escapeExemptions`, including the two existing variance entries,
   and enforce the bidirectional finding/exemption match. Add anchored scanner
   patterns for `Option.getUnsafe`, `Null.getUnsafe`, and `Array.getUnsafe`.
5. Update runner, matching, and inventory imports/expectations and the exact
   inventory of eight exempt cases carrying nine finding exemptions. Assert
   that the `%identity` case carries both its foreign-declaration and
   `%identity` entries and each other forgery case carries one. Add a synthetic
   ninth exempt case carrying a tenth finding as the negative control. Add the
   named examples and 100-run properties from `Verification plan`. Document
   that fixture forgeries never execute and do not change the two executable
   ReScript foreign boundaries.
6. Ablate opacity and each new scanner pattern, restore, and rerun focused
   suites. Run one `make all`, record matrix cost and exemption counts, and
   commit. Coverage has no new production `Never` path to measure.

End state: `GAP-NEVER` closes with fixture-only `EV-NEVER`; package contents
and public modules remain unchanged. Recovery: revert this commit, including
the escape-policy migration. Public `Never` and foreign-rejection handling
remain later work.

### `EP-M4` Reconcile documents and close delivery

1. Update `docs/design.md` §§4.2, 7, 10.1, and 12 so E1 rejects the named
   free-output signature mismatch, not every unsound body, and runtime mixed
   causes remain with design D8/E3/E9. Keep design D3 Direct adoption open.
2. Update `docs/context.md` §1 with actual implementation status and §7 with
   C22 for the two Firecrawl-retrieved rolling v12/latest variant manuals,
   dated 2026-12-09. Do not cite the unread LemmaScript scrape. Update §8's
   crosswalk only with actual evidence locations.
3. Update `docs/users-guide.md` for explicit ordinary injection, restricted open
   variants, `IO.result`, and the `Fx` recovery family. Do not present fixture
   `Never` or `DirectContract` as installable. Use no new untested fences (D8).
4. Update `docs/developers-guide.md` and `docs/repository-layout.md` with the
   actual fixtures, suite ownership, escape array policy, properties, and gate
   order. Update `README.md`, `CHANGELOG.md`, and `docs/contents.md` with
   actual public behaviour and this plan's status.
5. Amend `docs/roadmap.md` 1.2.3's success to say that the selected strategy
   retains remaining `E` and rejects free-output recovery now, while runtime
   mixed-cause preservation belongs to 1.3.1/1.3.5. Record completed 1.2.2 as
   the reused fixture-runner dependency. Only under owner-approved D10 and with
   every acceptance artefact present may both 1.2.3 boxes be checked; otherwise
   leave them unchecked and record partial delivery.
6. Reconcile every trace and ADR amendment. Fill `Progress`,
   `Artefacts and notes`, and `Outcomes & retrospective` with actual commands,
   revisions, case counts, ablations, proof-probe limits, and logs. Set
   `COMPLETE` only with no unresolved in-scope deviation.
7. Run final `make all`, then `make coverage` and `make audit` sequentially
   through the designated gate runner. Publishing an implementation branch or
   changing a pull request's readiness requires separate explicit
   authorization; merging and release remain forbidden here.

## Milestones and plateaus

- `EP-M0`: accepted scope, measured baseline, and reproducible probes.
  Acceptance: baseline evidence, actual diagnostics, generic-probe verdict, ADR
  010. Conformance: no production/public/dependency change. Recovery: remove
  scratch data and revert the docs commit. Remaining: every implementation gap.
  Compatibility: none.
- `EP-M1`: actual ordinary/open consumer evidence. Acceptance: `EV-COMPILER`,
  controls, ablations, and `make all`. Conformance: no production/runtime
  change. Recovery: revert the fixture commit. Remaining:
  recovery/Direct/`Never`. Compatibility: none.
- `EP-M2`: current standalone recovery plus Direct type evidence. Acceptance:
  `EV-RECOVERY`, `EV-DIRECT-TYPE`, generated/package consumers, ablations, and
  inspected coverage. Conformance: no production Cause/Direct/runner or
  compound-cause claim. Recovery: revert the atomic commit. Compatibility: no
  shim for private 0.0.0 APIs; update all callers together.
- `EP-M3`: fixture-local `Never` and fail-closed escape accounting. Acceptance:
  `EV-NEVER`, exact exemptions, properties, and ablations. Conformance: ADR 008
  and archive unchanged; no new executable unsafe boundary. Recovery: revert
  the commit. Remaining: public/adapter decisions. Compatibility: test-only
  schema migrates atomically, with no dual field.
- `EP-M4`: documents and evidence agree. Acceptance: `EV-PACKAGE`, `EV-GATES`,
  coverage/audit, owner-approved roadmap wording, and trace reconciliation.
  Conformance: no unrecorded deviation or overstated proof/runtime status.
  Recovery: revert the closure commit if only documentation is wrong.
  Compatibility: none.

Revert dependent milestones in reverse order (M4, M3, M2, M1, M0); never remove
an earlier milestone while a later one depends on it.

## Concrete steps

Run from the repository root with the pinned Bun environment. Use
`set -o pipefail` and a unique log for every focused, red, green, ablation, and
full-gate run. Do not overwrite earlier evidence.

```bash
LOG_DIR=/tmp/refex-123-validate-error-composition-variants
mkdir -p "$LOG_DIR"

make build 2>&1 | tee "$LOG_DIR/build-m2.out"
bun test ./tests/ErrorComposition.test.res.mjs 2>&1 | tee "$LOG_DIR/recovery-red.out"
bun test ./tests/compiler-fixtures.test.mjs -t 'case fx-error-open-compose' \
  2>&1 | tee "$LOG_DIR/open-red.out"

make fmt
make all 2>&1 | tee "$LOG_DIR/all-m2.out"
make coverage 2>&1 | tee "$LOG_DIR/coverage-m2.out"
make audit 2>&1 | tee "$LOG_DIR/audit-final.out"
```

Use the matching milestone and case names in each log. After production edits,
run `make build`, then stage consistently before `make all`:

```bash
git add src/IO.res src/IO.resi src/IO.res.mjs \
  src/Fx.res src/Fx.resi src/Fx.res.mjs
```

`make all` already runs `make check-fmt`, `make lint`, and `make test` in
order; do not run that trio again separately unless diagnosing a cited failure.
Run `make coverage` after `make all`, because `package-check` cleans
`coverage/`. Formatting can change diagnostic lines and controls: recapture
intended locations/fragments and rerun positive controls. Never hand-edit
generated JavaScript. No `make prove` target exists or is added in this task.

For the EP-M0 generic feasibility probe, use a fresh scratch root and separate
empty directories for each downloaded archive. Follow FX-1's pinned procedure in
`docs/evidence/verification-feasibility.md`: ReScript and runtime 12.3.1, Bun
1.4.2, LemmaScript 0.6.4, TypeScript 5.9.3, bignumber.js 11.1.5, Dafny 4.11.0,
and Z3 4.12.1 with the recorded archive hashes. Create a scratch
`run-generic-cause.sh` from the relevant FX-1 bridge/audit/check/mutation
steps, with a fail-closed checker for `GenericCause` only. The exact acceptance
command from that scratch root is:

```bash
DAFNY_HOME=/absolute/pinned/dafny-4.11.0 \
Z3_HOME=/absolute/pinned/z3-4.12.1-x64-glibc-2.35 \
  ./run-generic-cause.sh 2>&1 | tee generic-cause.out
```

The script must check exact tool versions, regenerate from an empty output
directory, run bridge/correspondence/check/mutation stages, reject missing or
extra obligations and proof escapes, and exit non-zero on a crash or surviving
mutant. Copy its source, hashes, output, and exit status into
`Artefacts and notes`; then remove the scratch root. This is not a repository
target or a production proof.

## Validation and acceptance

The accepted implementation must demonstrate:

- Every new compiler case appears in the focused or full-suite output. Accepts
  compile; rejects produce exactly one intended ReScript 12.3.1 diagnostic with
  concrete type fragments; weak generalization and infrastructure failures do
  not count.
- `tests/ErrorComposition.test.res.mjs` executes all named success, standalone
  failure, handler-failure, deferral, payload, callback-count, and repeat cases
  with zero failures. Targeted recovery and Direct ablations fail as specified,
  then pass after restoration.
- Fixture `Never` rejects ordinary construction and records each unsafe witness
  through exact bidirectional exemptions. No unsafe fixture executes and the
  two executable ReScript foreign boundaries remain unchanged.
- `make all` passes once per milestone and at final delivery, with generated
  output synchronized and clean packed JavaScript/ReScript consumers. Focused
  and ablation logs preserve their actual exit statuses.
- `make coverage` follows the final `make all`; the report shows every new
  production function and branch exercised by named tests. `make audit` runs
  separately and its exact result is recorded.
- The roadmap is checked only under the owner-approved amended wording. Guides
  distinguish specified, implemented, consumer-exercised, and runtime-verified
  behaviour. Production mixed causes, LC-1 to LC-5, and Direct runtime remain
  explicitly later.

EP-M0 records baseline test and compiler-case counts. Each milestone reports
the actual added cases rather than an invented aggregate. A green command whose
output lacks the named new test is not evidence.

## Idempotence and recovery

Compiler fixtures create and remove their temporary consumer; rerun them
without changing source. Scratch probes use fresh `/tmp` directories and are
removed after their source/output is captured. Do not use the shared Git stash;
use a reviewed WIP commit if work must be set aside.

Each milestone is an atomic rollback point. Restore temporary ablations
exactly, rebuild, rerun the focused suite, and inspect `git diff` before the
full gate. If a failure changes accepted architecture, exports, dependencies,
roadmap success, or proof scheduling, stop and mark the plan `BLOCKED` rather
than working around a tolerance.

For planning-only delivery, revert the single ExecPlan commit or close its
draft pull request. No implementation state exists to migrate.

## Artefacts and notes

Observed planning evidence on 2026-12-09:

```plaintext
Branch: 1-2-3-validate-error-composition-variants
HEAD/base: efa8322598ff80e5f8c54110629d0b24ef2999ce
Remote task branch: absent when first inspected
Requested ExecPlan before writing: absent
Roadmap 1.2.1 and 1.2.2: complete; 1.2.3 unchecked
CodeGraph source index: three TOML files; no ReScript symbols
GitHub API and SSH identities: leynos
Firecrawl: both ReScript variant manuals retrieved
Supplementary LemmaScript scrape: oversized; unread and unused
```

Initial planning validation:

- `make install` through `scrutineer`: exit 0, 84 packages installed, frozen
  `bun.lock` unchanged.
- `make all` through `scrutineer`: exit 2. ReScript format check and Biome
  passed; `mdtablefix --check` reported this plan `+112 -110` and stopped the
  run. Generated-output, lint, test, docs-check, spelling, and package-check
  did not run. Log:
  `/tmp/all-plan-refex-1-2-3-validate-error-composition-variants.out`.
- `make fmt` after expert review: exit 0; only the ExecPlan was reformatted.
- Revised-document `make all` through `scrutineer`: exit 2 under ambient Bun
  1.4.4. Formatting, generated-output, and lint passed. Tests reported 262
  passes and two failures in existing inventory controls, both five-second
  timeouts; the compiler matrix took 141.8 seconds. Later subtargets did not
  run. Log:
  `/tmp/all-revised-refex-1-2-3-validate-error-composition-variants.out`. This
  is an environment mismatch, not a passing candidate or a claimed source
  regression. The repository pin is Bun 1.4.2.
- `/home/leynos/.local/share/bun-versions/1.4.2/bin/bun --version`: printed
  `1.4.2`. `BUN=/home/leynos/.local/share/bun-versions/1.4.2/bin/bun make all`
  through `scrutineer`: exit 0. All subtargets passed; 264 tests ran with zero
  failures and 562 assertions, compiler fixtures took 62.3 seconds, spelling
  refreshed `typos.toml` without a diff, and package-check verified ten files
  plus JavaScript and multi-module ReScript consumers. Log:
  `/tmp/all-pinned-refex-1-2-3-validate-error-composition-variants.out`. A
  final rerun after recording this evidence uses a separate final log.

Implementation must append baseline, red/green, diagnostic, ablation,
generic-probe, coverage, audit, and final-gate entries with command, revision,
exit status, named tests/counts, and logs. A crashed or missing run is never a
killed mutant or satisfied negative fixture.

The later 1.3.1 production proof plan must name exact pins, clean regeneration,
per-obligation outcomes, correspondence, mutation, translation, and trusted
base before a project-standard proof target exists. EP-M0's scratch toy verdict
does not discharge that plan.

## Interfaces and dependencies

ADR 010 must contain only these surface and scheduling decisions:

1. Ordinary closed variants plus explicit injection remain default; open
   polymorphic variants require intentional independent extension.
2. Only `IO.result`, `Fx.result`, `Fx.catchError`, and `Fx.match` enter the
   public surface; public modules remain `IO` and `Fx`.
3. `Never` and `DirectContract` are fixture-local. Production `Cause` and Direct
   remain later; public `Never` moves explicitly from completed 1.2.1 decision
   D-5's 1.2.3 assignment to 1.3.1.
4. The generic tool-feasibility probe happens now; production cause proof and
   compound/runtime obligations remain selected and open at 1.3.1/1.3.5.
5. Roadmap 1.2.3 uses the owner-approved residual-`E` evidence wording before
   its boxes can be checked.
6. `fromResult`, `fromOption`, `mapResult`, `mapOption`, `extend`, traversals,
   release payloads, resources, and lifecycle APIs are not implied.

Add to `src/IO.resi` and implement in `src/IO.res`:

```rescript
let result: t<'a, 'e> => t<result<'a, 'e>, 'e>
```

Add to `src/Fx.resi` and implement in `src/Fx.res`:

```rescript
let result: t<'a, 'e, 'r> => t<result<'a, 'e>, 'e, 'r>
let catchError: (t<'a, 'e, 'r>, 'e => t<'a, 'e, 'r>) => t<'a, 'e, 'r>
let match: (
  t<'a, 'e, 'r>,
  ~onError: 'e => 'b,
  ~onSuccess: 'a => 'b,
) => t<'b, 'e, 'r>
```

`IO.result` is public because `Fx.res` compiles against `IO.resi`; it is the
only new primitive. The `Fx` derivations preserve residual `E` and, at 1.3.1, a
mixed cause left by `IO.result` must short-circuit before recovery handlers.

Add fixture-base `Never.res` and `Never.resi`; the interface is:

```rescript
type t
let absurd: t => 'a
```

Its implementation keeps `{absurd: 'a. 'a}` private and ignores the argument to
`JsError.panic`. No constructor or public package export is added.

Add fixture base `DirectContract.res/.resi` with this concrete shape:

```rescript
type scope<'e, 'r> = {
  run: 'a. Refex.Fx.t<'a, 'e, 'r> => promise<result<'a, 'e>>,
}

let result = (scope: scope<'e, 'r>, fx: Refex.Fx.t<'a, 'e, 'r>) => scope.run(fx)
```

A compile-only consumer accepts `scope` as a function parameter and applies
`DirectContract.result` to a matching `Fx` value. Mismatches change only the
scope/computation `E` or `R`, or the returned expected-value type. The fixture
runner may compile generated output but never executes it. EP-M0 must prove
this exact polymorphic-field syntax and the negative controls; failure triggers
the Direct evidence tolerance rather than a fallback stub.

No repository dependency changes are authorized. Reuse the existing IO
evaluator, fixture runner, consumers, and law suites. New escape helper/tests
remain suite-owned and never become a generic framework.

## Revision note

- 2026-12-09: initial draft from `efa8322`, followed by six-expert review. The
  revision makes `Never` fixture-local, reduces the primitive addition to
  `IO.result`, derives the other `Fx` recovery operations, replaces vacuous
  Direct/self-ascription shapes with concrete compile-time calls, requires
  module-ascription recovery negatives, plans the escape-policy split and
  properties, retains a bounded generic-proof feasibility experiment, and makes
  roadmap completion conditional on owner-approved evidence wording. Remaining
  work is planning-gate validation and explicit owner approval; implementation
  is not authorized.

- 2026-12-09: follow-up review resolved the exemption count as nine findings
  across eight cases, recorded the explicit public-`Never` move to 1.3.1, and
  corrected prose paths. The revised plan passed `make all` with pinned Bun
  1.4.2; earlier formatting and ambient-Bun failures remain recorded as such.
  The final evidence-only update is regated before commit. Owner approval is
  still required and implementation remains unauthorized.
